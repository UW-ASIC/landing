// Equivalence check: RTL model (dino.wasm) vs the gate netlist extracted from the chip's layout (gds json + gates.wasm)
const fs=require('fs');
const VGASimulator=require(require('path').join(__dirname,'../../static/sim.js'));
const FRAMES=+process.argv[2]||3;
(async()=>{
 const g=new VGASimulator(null,await WebAssembly.instantiate(fs.readFileSync(require('path').join(__dirname,'../../static/gates.wasm'))));
 g.load_circuit(JSON.parse(fs.readFileSync(require('path').join(__dirname,'../../static/gds/10_tt_um_uwasic_dinogame.json'))));
 const M=g.main, pins=g.pins;
 const r=(await WebAssembly.instantiate(fs.readFileSync(require('path').join(__dirname,'../../static/uw/dino/dino.wasm')))).instance.exports;
 r.reset();
 const uo=[...Array(8)].map((_,i)=>pins[`uo_out[${i}]`]); const snd=pins['uio_out[7]'];
 const settle=()=>{while(M.run_wave());};
 const S=M.state;
 M.set_signal(pins.ena,1);
 let mism=0, firstBad=-1, pmt=0;
 const N=420000*FRAMES;
 const padAt=k=>{const f=Math.floor(k/420000); if(f>=2&&f<4) return 0x180; if(f==6) return 0x040; return 0x000;}; // start+up, later down
 for(let k=0;k<N;k++){
   const pad=padAt(k); r.set_pad(pad);
   // RTL: one cycle
   r.run(1);
   // gates: same inputs (reproduce the pmod emulation of dino_main.c)
   const t=pmt; let data=0,clk=0,latch=0;
   if(t<96){data=(pad>>(11-Math.floor(t/8)))&1; clk=(t%8)>=4?1:0;} else latch=(t-96)<4?1:0;
   pmt=(pmt+1)%104;
   const ui=(latch<<4)|(clk<<5)|(data<<6);
   for(let i=0;i<8;i++) M.set_signal(pins[`ui_in[${i}]`],(ui>>i)&1);
   M.set_signal(pins.rst_n,k<16?0:1);
   M.set_signal(pins.clk,0); settle();
   let go=0; for(let i=0;i<8;i++) go|=(S[uo[i]]&1)<<i;
   const gs=S[snd]&1;
   if(go!==r.uo() || gs!==((r.uio()>>7)&1)){ mism++; if(firstBad<0){firstBad=k; console.log('first mismatch at cycle',k,'gate',go.toString(2),'rtl',r.uo().toString(2),'snd',gs,(r.uio()>>7)&1);} }
   M.set_signal(pins.clk,1); settle();
   if(k%420000==419999) console.log('frame',(k+1)/420000,'mismatches so far',mism,'state',r.probe(3),'pos',r.probe(4),'ob1',r.probe(6));
 }
 console.log('cycles',N,'mismatches',mism);
})();
