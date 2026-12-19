import json, sys
regs = json.load(open('dino_gen.c.regs.json'))
widths = [w for _, w in regs]
gates = []
for line in open('map.txt'):
    g, o, inv = map(int, line.split()); gates += [g, o, inv]
json.dump({'nbits': sum(widths), 'widths': widths, 'gates': gates}, open(sys.argv[1], 'w'), separators=(',', ':'))
print(len(gates)//3, 'gates mapped')
