// Runs the gift card flow against an in-memory database and a pretend Stripe and Brevo. Run: node --no-warnings scripts/test-giftcards.mjs
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import crypto from "node:crypto";
const mod = await import("../_worker.js");
const db = new DatabaseSync(":memory:");
for (const f of ["schema.sql","giftcards.sql"]) db.exec(fs.readFileSync(new URL("../"+f, import.meta.url),"utf8"));
const wrap = (sql) => { let args=[]; const o={ bind(...a){args=a;return o;}, run(){const r=db.prepare(sql).run(...args);return {meta:{changes:Number(r.changes)}};}, first(){return db.prepare(sql).get(...args)||null;}, all(){return {results:db.prepare(sql).all(...args)};} }; return o; };
const calls=[]; let sessN=0;
globalThis.fetch = async (url, init={}) => {
  const u=String(url); const body=init.body||"";
  calls.push({u,body});
  if(u.includes("api.stripe.com/v1/coupons")) { if(globalThis.__noCoupon) return new Response(JSON.stringify({error:{message:"permission"}}),{status:403}); } if(u.includes("api.stripe.com/v1/coupons")) return new Response(JSON.stringify({id:"co_"+(++sessN)}),{status:200});
  if(u.includes("api.stripe.com/v1/checkout/sessions")) return new Response(JSON.stringify({id:"cs_test_"+(++sessN),url:"https://checkout.stripe.com/x",currency:"cad"}),{status:200});
  if(u.includes("api.brevo.com")) return new Response("{}",{status:201});
  return new Response("{}",{status:404});
};
const catalog=[{slug:"the-link",name:"The Link",colors:["Navy"],sizes:["One size"],prices:{CAD:470,USD:331,GBP:249,EUR:296,AUD:479,AED:1217,ZAR:5466,NGN:445000}}];
const env={DB:{prepare:wrap}, STRIPE_SECRET_KEY:"sk_test", STRIPE_WEBHOOK_SECRET:"whsec", BREVO_API_KEY:"k", MAIL_FROM:"hi@zibura.com", ASSETS:{fetch:async(r)=>{const p=new URL(r.url||r).pathname; if(p==="/catalog.json")return new Response(JSON.stringify(catalog)); return new Response("x");}}};
const post=(path,body,extra={})=>mod.default.fetch(new Request("https://zibura.com"+path,{method:"POST",headers:{"content-type":"application/json","origin":"https://zibura.com",...extra},body:JSON.stringify(body)}),env);
let pass=0,fail=0; const ok=(c,m)=>{ if(c){pass++;console.log("ok  ",m)} else {fail++;console.log("FAIL",m)} };
const sign=async(obj)=>{const raw=JSON.stringify(obj);const t=Math.floor(Date.now()/1000);const v1=crypto.createHmac("sha256","whsec").update(t+"."+raw).digest("hex");return new Request("https://zibura.com/api/stripe/webhook",{method:"POST",headers:{"stripe-signature":`t=${t},v1=${v1}`},body:raw});};
const hook=async(type,o)=>mod.default.fetch(await sign({type,data:{object:o}}),env);

// 1 buy a gift card
let r=await post("/api/checkout",{currency:"CAD",items:[{slug:"gift-card",amount:100,toName:"Ada",toEmail:"ada@example.com",fromName:"Tomi",note:"Happy birthday <b>"}]});
let j=await r.json(); ok(r.status===200&&j.url,"gift card checkout opens");
let last=calls.filter(c=>c.u.includes("checkout/sessions")).pop().body; const q=new URLSearchParams(last);
ok(q.get("line_items[0][price_data][unit_amount]")==="10000","amount 10000");
ok(q.get("line_items[0][price_data][tax_behavior]")==="exclusive"&&!q.has("line_items[0][price_data][product_data][tax_code]"),"gift card taxed on top, default tax code");
ok(q.get("automatic_tax[enabled]")==="true","automatic tax on");
ok(!q.has("shipping_address_collection[allowed_countries][0]"),"no shipping for gift only");
ok(q.get("metadata[gift_cards]")==="1","metadata ids");
let card=db.prepare("select * from gift_cards").get(); ok(card.status==="pending"&&card.amount===10000&&card.stripe_session.startsWith("cs_test"),"pending row linked");
// bad amounts
r=await post("/api/checkout",{currency:"CAD",items:[{slug:"gift-card",amount:1001,toName:"A",toEmail:"a@b.co",fromName:"T"}]}); ok(r.status===400,"over max refused");
r=await post("/api/checkout",{currency:"CAD",items:[{slug:"gift-card",amount:12.5,toName:"A",toEmail:"a@b.co",fromName:"T"}]}); ok(r.status===400,"decimal refused");
r=await post("/api/checkout",{currency:"CAD",items:[{slug:"gift-card",amount:10,toName:"A",toEmail:"nope",fromName:"T"}]}); ok(r.status===400,"bad email refused");
// code can't pay for gift card
r=await post("/api/checkout",{currency:"CAD",giftCode:"ZIB-AAAA-AAAA-AAAA",items:[{slug:"gift-card",amount:10,forSelf:true}]}); ok(r.status===400,"code on gift card refused");

// 2 payment webhook
const sess={id:card.stripe_session,payment_status:"paid",payment_intent:"pi_1",customer_details:{email:"tomi@example.com",name:"Tomi A"},metadata:{gift_cards:"1"},amount_total:10000,currency:"cad"};
calls.length=0;
r=await hook("checkout.session.completed",sess); ok(r.status===200,"webhook accepted");
card=db.prepare("select * from gift_cards").get(); ok(card.status==="active"&&card.emailed_at,"card active + emailed");
const mails=calls.filter(c=>c.u.includes("smtp/email")).map(c=>JSON.parse(c.body));
ok(mails.some(m=>m.to[0].email==="ada@example.com"&&/Tomi sent you/.test(m.subject)),"recipient email sent");
ok(mails.some(m=>m.to[0].email==="tomi@example.com"&&/on its way/.test(m.subject)),"buyer receipt sent");
const rm=mails.find(m=>m.to[0].email==="ada@example.com"); ok(rm.htmlContent.includes(card.code.slice(0,3)+"-")&&!rm.htmlContent.includes("<b>"),"code shown, note escaped");
const nm=mails.length; await hook("checkout.session.completed",sess); ok(calls.filter(c=>c.u.includes("smtp/email")).length===nm,"second webhook sends nothing");
// 3 check
const code=card.code; const shown=code.slice(0,3)+"-"+code.slice(3,7)+"-"+code.slice(7,11)+"-"+code.slice(11);
r=await post("/api/giftcard/check",{code:shown.toLowerCase()}); j=await r.json(); ok(j.balance===10000&&j.currency==="CAD","balance check 10000");
r=await post("/api/giftcard/check",{code:"ZIB-AAAA-AAAA-AAAA"}); ok(r.status===404,"unknown code 404");

// 4 spend on The Link (470) with code 100 -> discount 100
r=await post("/api/checkout",{currency:"USD",giftCode:shown,items:[{slug:"the-link",color:"Navy",size:"One size",qty:1}]}); j=await r.json(); ok(r.status===200,"code checkout opens: "+JSON.stringify(j));
last=calls.filter(c=>c.u.includes("checkout/sessions")).pop().body; const q2=new URLSearchParams(last);
ok(q2.get("line_items[0][price_data][currency]")==="cad","currency switched to card's CAD");
ok(q2.get("discounts[0][coupon]")?.startsWith("co_"),"coupon on session");
ok(calls.filter(c=>c.u.includes("/coupons")).pop().body.includes("amount_off=10000"),"coupon 10000");
ok(q2.has("expires_at"),"session expiry set");
ok(q2.get("shipping_address_collection[allowed_countries][0]"),"shipping asked for product");
let hold=db.prepare("select * from gift_card_tx where kind='hold'").get(); ok(hold.state==="held"&&hold.amount===-10000&&hold.session.startsWith("cs_test"),"hold row linked to session");
r=await post("/api/giftcard/check",{code:shown}); j=await r.json(); ok(j.balance===0,"balance 0 while held");
// second checkout can't reuse
r=await post("/api/checkout",{currency:"CAD",giftCode:shown,items:[{slug:"the-link",color:"Navy",size:"One size",qty:1}]}); ok(r.status===400,"held money can't be used twice");
// 5 expiry releases
await hook("checkout.session.expired",{id:hold.session}); r=await post("/api/giftcard/check",{code:shown}); j=await r.json(); ok(j.balance===10000,"expired checkout gives balance back");
// new checkout and pay
r=await post("/api/checkout",{currency:"CAD",giftCode:shown,items:[{slug:"the-link",color:"Navy",size:"One size",qty:1}]}); ok(r.status===200,"new checkout after release");
hold=db.prepare("select * from gift_card_tx where kind='hold' and state='held'").get();
await hook("checkout.session.completed",{id:hold.session,payment_status:"paid",payment_intent:"pi_2",customer_details:{email:"b@c.co"},metadata:{},amount_total:37000});
r=await post("/api/giftcard/check",{code:shown}); j=await r.json(); ok(j.balance===0&&j.lastUsed,"paid order spends card for good");
// 6 refund restores
await hook("charge.refunded",{id:"ch_2",payment_intent:"pi_2",refunded:true});
r=await post("/api/giftcard/check",{code:shown}); j=await r.json(); ok(j.balance===10000,"full refund restores balance");
await hook("charge.refunded",{id:"ch_2",payment_intent:"pi_2",refunded:true});
r=await post("/api/giftcard/check",{code:shown}); j=await r.json(); ok(j.balance===10000,"refund twice restores once");
// 7 min-charge: order 470 with card of 46999? use adjust: set balance so that rest <50
const admin=(b)=>post("/api/admin/giftcard",b,{"x-admin-key":"adm"}); env.ADMIN_KEY="adm";
r=await admin({code:shown,action:"adjust",amount:369.5,note:"test"}); j=await r.json(); ok(j.balance===46950,"admin adjust");
r=await post("/api/checkout",{currency:"CAD",giftCode:shown,items:[{slug:"the-link",color:"Navy",size:"One size",qty:1}]}); ok(r.status===200,"checkout with 469.50 card");
ok(calls.filter(c=>c.u.includes("/coupons")).pop().body.includes("amount_off=46950"),"leaves 0.50 to pay (>= minimum)");
// whole order covered
// release held
db.exec("update gift_card_tx set state='released' where state='held'");
r=await admin({code:shown,action:"adjust",amount:0.5});
r=await post("/api/checkout",{currency:"CAD",giftCode:shown,items:[{slug:"the-link",color:"Navy",size:"One size",qty:1}]});
ok(calls.filter(c=>c.u.includes("/coupons")).pop().body.includes("amount_off=47000"),"card covers whole order exactly");
// no_payment_required
hold=db.prepare("select * from gift_card_tx where kind='hold' and state='held'").get();
await hook("checkout.session.completed",{id:hold.session,payment_status:"no_payment_required",payment_intent:null,customer_details:{email:"b@c.co"},metadata:{},amount_total:0});
r=await post("/api/giftcard/check",{code:shown}); j=await r.json(); ok(j.balance===0,"zero-total order spends card");
// ---- Stripe key without coupon permission: the amount comes off the item prices instead
globalThis.__noCoupon = true;
db.exec("update gift_card_tx set state='released' where state='held'");
await admin({code:shown,action:"adjust",amount:50,note:"top up"});
await post("/api/checkout",{currency:"CAD",giftCode:shown,items:[{slug:"the-link",color:"Navy",size:"One size",qty:2}]});
const lq=new URLSearchParams(calls.filter(c=>c.u.includes("checkout/sessions")).pop().body);
const a0=Number(lq.get("line_items[0][price_data][unit_amount]")), a1=Number(lq.get("line_items[1][price_data][unit_amount]"));
ok(!lq.has("discounts[0][coupon]"),"no coupon when Stripe refuses it");
ok(a0+a1===94000-5000,"two units lowered by exactly the card amount (balance 50.00): "+(a0+a1));
ok(/gift card applied/.test(lq.get("line_items[0][price_data][product_data][description]")),"description says gift card applied");
globalThis.__noCoupon = false;
// admin cancel + full refund of purchase
r=await admin({code:shown,action:"cancel"}); r=await post("/api/giftcard/check",{code:shown}); ok(r.status===410,"cancelled card refused");
// refund of purchase cancels
let g2=await post("/api/checkout",{currency:"CAD",items:[{slug:"gift-card",amount:25,forSelf:true}]}); 
const c2=db.prepare("select * from gift_cards where for_self=1").get();
await hook("checkout.session.completed",{id:c2.stripe_session,payment_status:"paid",payment_intent:"pi_9",customer_details:{email:"me@x.co"},metadata:{},amount_total:2500});
ok(db.prepare("select status from gift_cards where id=?").get(c2.id).status==="active","self card active");
ok(calls.filter(c=>c.u.includes("smtp/email")).map(c=>JSON.parse(c.body)).some(m=>m.to[0].email==="me@x.co"&&m.subject==="Your Zibura gift card"),"self email sent to buyer");
await hook("charge.refunded",{id:"ch_9",payment_intent:"pi_9",refunded:true});
ok(db.prepare("select status from gift_cards where id=?").get(c2.id).status==="cancelled","refunded purchase cancels card");

// code plus a gift card in the same order: code pays for products only
db.prepare("insert into gift_cards (code,currency,amount,status,created_at) values ('ZIBMKMKMKMKMKMK','CAD',20000,'active','2026-12-07')").run();
const mx=db.prepare("select id from gift_cards where code='ZIBMKMKMKMKMKMK'").get();
db.prepare("insert into gift_card_tx (card_id,kind,amount,state,created_at) values (?,'issue',20000,'final','2026-12-07')").run(mx.id);
r=await post("/api/checkout",{currency:"CAD",giftCode:"ZIB-MKMK-MKMK-MKMK",items:[{slug:"the-link",color:"Navy",size:"One size",qty:1},{slug:"gift-card",amount:50,forSelf:true}]}); j=await r.json(); ok(r.status===200,"code with gift card in cart opens: "+JSON.stringify(j));
last=calls.filter(c=>c.u.includes("checkout/sessions")).pop().body; const q3=new URLSearchParams(last);
ok(q3.get("line_items[0][price_data][unit_amount]")==="27000"&&q3.get("line_items[1][price_data][unit_amount]")==="5000"&&!q3.has("discounts[0][coupon]"),"code lowers the product only, gift card stays 5000");
r=await post("/api/checkout",{currency:"CAD",giftCode:"ZIB-MKMK-MKMK-MKMK",items:[{slug:"gift-card",amount:50,forSelf:true}]}); ok(r.status===400,"code alone on gift card refused");

// guesswork rate limit
console.log(pass+" passed, "+fail+" failed");
