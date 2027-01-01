"use strict";
let shout, defaultShout, activeShout;
async function decodeShout(bytes) {
  const clip = await audio.decodeAudioData(bytes);
  const a = clip.getChannelData(0);
  let peak=0, start=0, end=a.length;
  for (const x of a) peak=Math.max(peak,Math.abs(x));
  if (peak<.001) throw Error("silent");
  while (Math.abs(a[start])<peak*.045) start++;
  while (Math.abs(a[end-1])<peak*.022) end--;
  const rate=clip.sampleRate;
  start=Math.max(0,start-Math.round(rate*.018));
  end=Math.min(end,a.length);
  if ((end-start)/rate>1.3) throw Error("long");
  const buffer=audio.createBuffer(1,end-start,rate);
  const out=buffer.getChannelData(0);
  for(let i=0;i<out.length;i++)
    out[i]=a[start+i]/peak*Math.min(1,i/(rate*.004),(out.length-1-i)/(rate*.012));
  return buffer;
}
function callOut(rate=1) {
  if (!audio || !shout || data.muted) return;
  if (activeShout) activeShout.stop();
  const voice=audio.createBufferSource(), gain=audio.createGain();
  voice.buffer=shout;
  voice.playbackRate.value=shout===defaultShout ? rate : clamp(shout.duration/.41,1,1.18);
  gain.gain.value=.76;
  voice.connect(gain);
  gain.connect(bus);
  voice.start();
  activeShout=voice;
}
function loadShout() {
  // Synchronous PCM keeps the very first swing audible even offline.
  const pcm = atob(shoutPCM);
  defaultShout = audio.createBuffer(1, pcm.length/2, 24000);
  const channel = defaultShout.getChannelData(0);
  for (let i=0;i<channel.length;i++) {
    const sample = pcm.charCodeAt(2*i) | (pcm.charCodeAt(2*i+1)<<8);
    channel[i] = (sample<<16>>16)/32768;
  }
  shout = defaultShout;
  try {
    const saved=localStorage.chaiShout;
    if(saved) decodeShout(Uint8Array.from(atob(saved),c=>c.charCodeAt(0)).buffer)
      .then(clip=>shout=clip).catch(()=>{});
  } catch {}
}
function bindVoice() {
  $("voice").onclick=()=> {
    const input=document.createElement("input");
    input.type="file";
    input.accept="audio/*";
    input.onchange=async()=>{
      const file=input.files[0];
      if(!file) return;
      if(data.muted) { $("voice").textContent="请先打开音效"; return; }
      wake();
      try {
        if(file.size>1500000) throw Error("large");
        const bytes=await file.arrayBuffer();
        const clip=await decodeShout(bytes.slice(0));
        let raw="";
        for(const byte of new Uint8Array(bytes)) raw+=String.fromCharCode(byte);
        localStorage.chaiShout=btoa(raw);
        shout=clip;
        callOut();
        $("voice").textContent="已保存「八十」· 点击更换";
      } catch {
        $("voice").textContent="请选择 1.3 秒内的清晰短录音";
      }
    };
    input.click();
  };
  if ($("resetVoice")) $("resetVoice").onclick=()=>{
    localStorage.removeItem("chaiShout");
    shout=defaultShout;
    callOut();
    pause();
  };
  if ($("listen")) $("listen").onclick=()=>{wake();callOut();};
}
