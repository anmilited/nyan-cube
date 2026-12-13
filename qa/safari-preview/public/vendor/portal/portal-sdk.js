// QA adapter only. No Firebase imports, credentials, ranking or spectate implementation.
export async function getPortalSession(){if(!globalThis.__qaSession)throw Error('QA_SESSION_REQUIRED');return globalThis.__qaSession}
export async function getPortalPlayer(){return {uid:globalThis.__qaSession?.auth.currentUser?.uid,nickname:'架空QAプレイヤー'}}
