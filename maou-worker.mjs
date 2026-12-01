import {generateMaou} from './maou.mjs?v=0.4.0';
self.onmessage=e=>{const seed=e.data?.seed;try{const st=generateMaou(seed,p=>self.postMessage({progress:p}));self.postMessage({st})}catch(error){self.postMessage({error:String(error.message||error)})}};
