"""Compile the Dino Game RTL (Yosys JSON netlist, single posedge clock) into a fast C model.

Every combinational cell becomes one line of straight-line C in topological order. Cells are grouped by the
set of register bits in their transitive fan-in; a group only re-evaluates on cycles where one of those register
bits changed (e.g. the renderer only when hpos[9:2] / vpos / game state move), which keeps the model exact while
skipping most of the per-pixel work.
"""
import json, sys, re
from collections import defaultdict

net = json.load(open(sys.argv[1]))['modules']['tt_um_uwasic_dinogame']
PROBES = sys.argv[2].split(',') if len(sys.argv) > 2 else []
cells = {n: c for n, c in net['cells'].items() if c['type'] != '$scopeinfo'}
ports = net['ports']

FF = {'$dff', '$dffe', '$sdff', '$sdffe', '$sdffce'}
# --- variables: each cell output / input port is one uint64 variable
var_of_bit = {}          # net bit -> (var index, bit position)
vars_ = []               # (name, width)
def newvar(name, bits):
    i = len(vars_); vars_.append((name, len(bits)))
    for k, b in enumerate(bits):
        if isinstance(b, int): var_of_bit[b] = (i, k)
    return i
in_var = {}
for p, d in ports.items():
    if d['direction'] == 'input': in_var[p] = newvar('in_' + p, d['bits'])
out_var = {}
for n, c in cells.items():
    oport = 'Q' if c['type'] in FF else 'Y'
    out_var[n] = newvar(n, c['connections'][oport])

def W(c, p): return len(c['connections'][p])
def mask(w): return '0xFFFFFFFFFFFFFFFFull' if w >= 64 else hex((1 << w) - 1) + 'ull'

def expr(bits):
    """C expression for a bit vector (concatenation of slices of variables / constants)."""
    parts, k = [], 0
    while k < len(bits):
        b = bits[k]
        if isinstance(b, str):
            if b == '1': parts.append(f'(1ull<<{k})')
            k += 1; continue
        v, p = var_of_bit[b]; n = 1
        while k + n < len(bits) and isinstance(bits[k + n], int) and var_of_bit[bits[k + n]] == (v, p + n): n += 1
        s = f'v[{v}]'
        if p: s = f'({s}>>{p})'
        if p + n < vars_[v][1]: s = f'({s}&{mask(n)})'
        if k: s = f'({s}<<{k})'
        parts.append(s); k += n
    return '|'.join(parts) if parts else '0ull'

def cell_code(n, c):
    t, cn = c['type'], c['connections']; y = out_var[n]; wy = W(c, 'Y'); m = mask(wy)
    A = lambda: f'({expr(cn["A"])})'; B = lambda: f'({expr(cn["B"])})'
    bin_ = {'$and': '&', '$or': '|', '$xor': '^', '$add': '+', '$sub': '-'}
    cmp_ = {'$eq': '==', '$ne': '!=', '$lt': '<', '$le': '<=', '$gt': '>', '$ge': '>='}
    if t in bin_: e = f'(({A()}{bin_[t]}{B()})&{m})'
    elif t == '$xnor': e = f'((~({A()}^{B()}))&{m})'
    elif t == '$not': e = f'((~{A()})&{m})'
    elif t in cmp_: e = f'(uint64_t)({A()}{cmp_[t]}{B()})'
    elif t == '$logic_and': e = f'(uint64_t)({A()}&&{B()})'
    elif t == '$logic_or': e = f'(uint64_t)({A()}||{B()})'
    elif t == '$logic_not': e = f'(uint64_t)(!{A()})'
    elif t in ('$reduce_or', '$reduce_bool'): e = f'(uint64_t)({A()}!=0)'
    elif t == '$reduce_and': e = f'(uint64_t)({A()}=={mask(W(c,"A"))})'
    elif t == '$mux': e = f'(({expr(cn["S"])})?{B()}:{A()})'
    elif t == '$shiftx':
        wa = W(c, 'A'); e = f'(({B()})<{wa}?(({A()}>>({B()}))&{m}):0ull)'
    elif t == '$pmux':
        sw = W(c, 'S'); s = cn['S']; b = cn['B']; e = A()
        for i in reversed(range(sw)):
            e = f'(({expr([s[i]])})?({expr(b[i*wy:(i+1)*wy])}):{e})'
    else: raise SystemExit('unsupported ' + t)
    return f'v[{y}]={e};'

comb = [n for n, c in cells.items() if c['type'] not in FF]
ffs = [n for n, c in cells.items() if c['type'] in FF]
for n in ffs: assert cells[n]['parameters']['CLK_POLARITY'].lstrip('0') == '1'

def in_bits(c):
    return [b for p, bits in c['connections'].items() if c['port_directions'][p] == 'input' for b in bits if isinstance(b, int)]
producer = {}
for n in comb:
    for b in cells[n]['connections']['Y']:
        if isinstance(b, int): producer[b] = n
# topo sort
order, state = [], {}
sys.setrecursionlimit(100000)
def visit(n):
    if state.get(n) == 2: return
    assert state.get(n) != 1, 'comb loop at ' + n
    state[n] = 1
    for b in in_bits(cells[n]):
        if b in producer: visit(producer[b])
    state[n] = 2; order.append(n)
for n in comb: visit(n)

# --- source bits: register bits + input bits, each gets an index in a change bitmap
src_index = {}
for n in ffs:
    for b in cells[n]['connections']['Q']: src_index[b] = len(src_index)
for p in in_var:
    for b in ports[p]['bits']: src_index[b] = len(src_index)
NS = len(src_index); NW = (NS + 63) // 64
fanin = {}
for n in order:
    s = set()
    for b in in_bits(cells[n]):
        if b in producer: s |= fanin[producer[b]]
        elif b in src_index: s.add(src_index[b])
    fanin[n] = frozenset(s)

# group consecutive cells (in a topo order that clusters equal fan-in sets) into guarded blocks
# stable re-ordering: Kahn's algorithm preferring the current group's signature
deps = {n: {producer[b] for b in in_bits(cells[n]) if b in producer} for n in order}
users = defaultdict(set)
for n, ds in deps.items():
    for d in ds: users[d].add(n)
indeg = {n: len(deps[n]) for n in order}
ready = [n for n in order if indeg[n] == 0]
pos = {n: i for i, n in enumerate(order)}
seq, cur = [], None
while ready:
    same = [n for n in ready if fanin[n] == cur]
    n = min(same or ready, key=lambda x: pos[x])
    ready.remove(n); seq.append(n); cur = fanin[n]
    for u in users[n]:
        indeg[u] -= 1
        if indeg[u] == 0: ready.append(u)
assert len(seq) == len(order)
blocks = []
for n in seq:
    if blocks and blocks[-1][0] == fanin[n]: blocks[-1][1].append(n)
    else: blocks.append((fanin[n], [n]))

def guard(sig):
    words = defaultdict(int)
    for i in sig: words[i // 64] |= 1 << (i % 64)
    return '||'.join(f'(chg[{w}]&{hex(m)}ull)' for w, m in sorted(words.items())) or 'fst'

# --- FF update code: compute next values into nx[], then commit and record changed bits
ff_code, commit = [], []
for k, n in enumerate(ffs):
    c = cells[n]; t = c['type']; cn = c['connections']; pr = c['parameters']; q = out_var[n]; wq = len(cn['Q'])
    D = f'({expr(cn["D"])})'
    pol = lambda key: '' if pr[key].lstrip('0') == '1' else '!'
    if t == '$dff': e = D
    elif t == '$dffe': e = f'({pol("EN_POLARITY")}({expr(cn["EN"])})?{D}:v[{q}])'
    else:
        rv = int(pr['SRST_VALUE'], 2); sr = f'{pol("SRST_POLARITY")}({expr(cn["SRST"])})'
        if t == '$sdff': e = f'({sr}?{rv}ull:{D})'
        elif t == '$sdffe': e = f'({sr}?{rv}ull:({pol("EN_POLARITY")}({expr(cn["EN"])})?{D}:v[{q}]))'
        else: e = f'({pol("EN_POLARITY")}({expr(cn["EN"])})?({sr}?{rv}ull:{D}):v[{q}])'
    ff_code.append(f'nx[{k}]={e};')
    base = src_index[cn['Q'][0]]
    assert all(src_index[b] == base + i for i, b in enumerate(cn['Q']))
    commit.append((k, q, base, wq))

def mark(base, w, x):
    # OR the changed-bit word x (w bits) into chg at bit offset base
    lo, off = base // 64, base % 64
    s = f'chg[{lo}]|={x}<<{off};'
    if off + w > 64: s += f'chg[{lo+1}]|={x}>>{64-off};'
    return s

# --- probes (named wires): expressions read after a cycle
probes = []
for p in PROBES:
    bits = net['netnames'][p]['bits']
    probes.append((p, expr(bits), len(bits)))

NB=len(blocks)
GUARD = '--guard' in sys.argv
C = []
C.append('#include <stdint.h>\n#define EXPORT(n) __attribute__((export_name(n)))')
C.append(f'static uint64_t v[{len(vars_)}], nx[{len(ffs)}], chg[{NW}];')
C.append('static int first = 1;')
C.append('static void eval(void){')
C.append('  int fst=first; if(first){' + ''.join(f'chg[{i}]=~0ull;' for i in range(NW)) + 'first=0;}')
for sig, ns in blocks:
    body = ''.join(cell_code(n, cells[n]) for n in ns)
    C.append(f'  if({guard(sig)}){{{body}}}' if GUARD else '  ' + body)
C.append('}')
C.append('static void tick_clock(void){')
C.append('  ' + ''.join(ff_code))
C.append('  ' + ''.join(f'chg[{i}]=0;' for i in range(NW)))
for k, q, base, w in commit:
    C.append(f'  {{uint64_t x=v[{q}]^nx[{k}]; if(x){{v[{q}]=nx[{k}];{mark(base,w,"x")}}}}}')
C.append('}')
C.append('static void set_in(int var,uint64_t val,int base,int w){uint64_t x=v[var]^val; if(x){v[var]=val;' + 'int lo=base/64,off=base%64; chg[lo]|=x<<off; if(off+w>64) chg[lo+1]|=x>>(64-off);}}')
inputs_c = {p: (in_var[p], src_index[ports[p]['bits'][0]], len(ports[p]['bits'])) for p in in_var}
for p, (vi, base, w) in inputs_c.items():
    C.append(f'#define SET_{p.upper()}(x) set_in({vi},(x),{base},{w})')
C.append(f'#define UO_OUT ({expr(ports["uo_out"]["bits"])})')
C.append(f'#define UIO_OUT ({expr(ports["uio_out"]["bits"])})')
C.append(f'#define NPROBE {len(probes)}')
C.append('static uint64_t probe(int i){switch(i){' + ''.join(f'case {i}:return {e};' for i, (_, e, _) in enumerate(probes)) + '}return 0;}')
C.append('static const int probe_w[] = {' + ','.join(str(w) for _, _, w in probes) + (',' if not probes else '') + '0};')
C.append(f'#define NREG {len(ffs)}')
C.append('static const int reg_var[] = {' + ','.join(str(out_var[n]) for n in ffs) + '};')
C.append('static const int reg_w[] = {' + ','.join(str(len(cells[n]['connections']['Q'])) for n in ffs) + '};')
json.dump([[re.sub(r'^\$flatten\\', '', n), len(cells[n]['connections']['Q'])] for n in ffs], open(sys.argv[3] + '.regs.json', 'w'))
open(sys.argv[3], 'w').write('\n'.join(C) + '\n')
print(f'{len(order)} comb cells in {len(blocks)} blocks, {len(ffs)} registers ({NS} source bits), {len(probes)} probes', file=sys.stderr)
