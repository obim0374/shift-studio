/* Two overlapping, swept delay-line grains. Intended for creative voice
   effects, not voice cloning; no recordings are retained. */
class PitchShift extends AudioWorkletProcessor {
 static get parameterDescriptors(){return [{name:'ratio',defaultValue:1,minValue:.7,maxValue:1.45,automationRate:'k-rate'}]}
 constructor(){super();this.buffer=new Float32Array(32768);this.write=0;this.phase=0;this.window=Math.max(256,Math.floor(sampleRate*.055));}
 read(delay){let p=this.write-delay;while(p<0)p+=this.buffer.length;const i=Math.floor(p)%this.buffer.length;const f=p-Math.floor(p);return this.buffer[i]*(1-f)+this.buffer[(i+1)%this.buffer.length]*f;}
 process(inputs,outputs,parameters){const src=inputs[0]?.[0],dst=outputs[0]?.[0];if(!dst)return true;const ratio=parameters.ratio[0];for(let i=0;i<dst.length;i++){const s=src?.[i]??0;this.buffer[this.write]=s;if(Math.abs(ratio-1)<.001){dst[i]=s;}else{const p=this.phase,p2=(p+.5)%1,w=(1-Math.cos(2*Math.PI*p))/2;const d1=32+this.window*(ratio>1?1-p:p),d2=32+this.window*(ratio>1?1-p2:p2);dst[i]=this.read(d1)*w+this.read(d2)*(1-w);this.phase=(this.phase+Math.abs(ratio-1)/this.window)%1;}this.write=(this.write+1)%this.buffer.length;}return true;}
}
registerProcessor('shift-pitch',PitchShift);
