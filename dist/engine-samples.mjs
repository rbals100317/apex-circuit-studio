// Same-origin assets: no third-party request or decoding in the render loop.
export class EngineSamples{
 constructor(context,fetcher=globalThis.fetch){this.buffers=null;this.status='loading';this.ready=this.load(context,fetcher);}
 async load(a,fetcher){try{if(!a.decodeAudioData||!fetcher){this.status='unavailable';return;}const buffers=await Promise.all(['engine-idle.wav','engine-load.wav'].map(async name=>{const response=await fetcher(new URL('./audio/'+name,import.meta.url));if(!response.ok)throw Error('Audio asset unavailable');return a.decodeAudioData(await response.arrayBuffer());}));this.buffers=buffers;this.status='ready';}catch{this.status='fallback';}}
}
