import {generatePractice} from './practice.mjs?v=0.6.0';
self.onmessage=e=>{try{const {level,seed,generator}=e.data;self.postMessage({st:generatePractice(level,seed,{generator})})}catch(error){self.postMessage({error:String(error.message||error)})}};
