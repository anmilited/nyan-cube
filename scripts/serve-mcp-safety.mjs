// Explicit local QA tool. Never publishes a preview or contacts real services.
import {safetyServer} from '../tests/mcp-safety-server.mjs';
const port=Number(process.env.MCP_SAFARI_PORT??3217);
if(!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('INVALID_LOCAL_PORT');
const {origin}=await safetyServer({port,inject:true});
console.log('模擬データ専用・外部通信禁止：'+origin+'/maou-recovery.html');
console.log('実データを持つブラウザープロファイルでは開かず、試験専用プライベートウィンドウを使用してください。');
