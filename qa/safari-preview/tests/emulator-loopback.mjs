// Test runner preload ONLY. Firebase's Node WS adapter ignores NO_PROXY.
// Honor loopback exclusion for this demo emulator, and refuse all other WS URLs.
// Inherited proxy/CA settings remain untouched; no product sources are patched.
import {createRequire} from 'node:module';
const require=createRequire(process.env.MCP_FIREBASE_PACKAGE??'/workspace/.mcp-tools/package.json');
const ws=require('faye-websocket'),Native=ws.Client;
ws.Client=class extends Native{constructor(url,protocols,options){const u=new URL(url);if(u.protocol!=='ws:'||u.hostname!=='127.0.0.1'||u.port!=='9000'||!u.searchParams.get('ns')?.startsWith('demo-nyan-cloud-sync'))throw Error('EMULATOR_ONLY');const local={...options};delete local.proxy;super(url,protocols,local)}};
