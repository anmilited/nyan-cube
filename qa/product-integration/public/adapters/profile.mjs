const qa=()=>{if(!globalThis.__PRODUCT_QA__)throw Error('QA_CAPABILITIES_REQUIRED');if(globalThis.__PRODUCT_QA__.isClosed())throw Error('QA_REALM_CLOSED');return globalThis.__PRODUCT_QA__};
export const getPortalPlayer=async()=>({uid:qa().UID,nickname:'隔離QAプレイヤー'});
export const getPortalSession=async()=>qa().session;
export const assertPortalOwner=uid=>{if(uid!==qa().UID||qa().session.auth.currentUser.uid!==uid)throw Error('AUTH_CHANGED')};
export const newResultId=()=>crypto.randomUUID();
export const submitResult=async value=>{qa().log('mock-ranking-attempt',{resultId:value.resultId,metric:value.metric,owner:value.playerUid});return {status:'blocked',reason:'QA_NO_RANKING_TRANSPORT'}};
