// No admin credentials. Database rules enforce age and vacancy at deletion time.
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const context = {window:{}};
runInNewContext(readFileSync(new URL("../firebase-config.js",import.meta.url),"utf8"),context);
const {apiKey,databaseURL} = context.window.WMG_FIREBASE;
const auth = (action,body) => fetch("https://identitytoolkit.googleapis.com/v1/accounts:"+action+"?key="+apiKey,
  {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
const login = await auth("signUp",{returnSecureToken:true});
if (!login.ok) throw Error("Anonymous login failed: "+login.status);
const {idToken} = await login.json();
const request = (path,method="GET",params={}) => fetch(databaseURL+"/wmg/v2/"+path+".json?"+
  new URLSearchParams({...params,auth:idToken}),{method,signal:AbortSignal.timeout(15000)});
try {
  const hour = 3600000;
  const response = await request("expiry","GET",{orderBy:'"t"',endAt:Math.floor(Date.now()/hour)*hour-6*hour,limitToFirst:100});
  if (!response.ok) throw Error("Expiry query failed: "+response.status);
  const codes = Object.keys(await response.json() || {});
  let cleaned=0;
  for (const code of codes) {
    if (!/^[A-Z0-9]{4,8}$/.test(code)) throw Error("Unexpected room key");
    const result = await request("rooms/"+code,"DELETE");
    if (result.status===401 || result.status===403) continue; // Active or renewed.
    if (!result.ok) throw Error("Room cleanup failed: "+result.status);
    const marker = await request("expiry/"+code,"DELETE");
    if (marker.ok) cleaned++;
    else if (![401,403].includes(marker.status)) throw Error("Marker cleanup failed: "+marker.status);
  }
  console.log("Candidates:",codes.length,"cleaned:",cleaned);
} finally {
  if (!(await auth("delete",{idToken})).ok) throw Error("Temporary account cleanup failed");
}
