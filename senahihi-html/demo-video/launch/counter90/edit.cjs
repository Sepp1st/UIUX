const fs=require('fs'),areas=require('./frames/areas.json'),scr=require('./frames/screens.json')
const cues=[
[6,'home','go:w21#1',7.5],
[7.5,'match',[19,505,352,131],9.5,'go:w01#1'],
[9.5,'found','customer:tu',11.5],
[11.5,'private','balance-card',13,'reveal'],[13,'open','balance-card',14.5,'new-debt'],
[14.5,'details',[20,275,350,297]],[16.5,'details','balance-preview',18,'use-details'],
[18,'debt','balance-preview',20.5,'save-debt'],
[20.5,'fail','receipt-title'],[21.5,'fail','retry-save',23],
[23,'saved',[22,193,346,100]],[24.5,'saved','data-row#3',26.5,'go:w02'],
[26.5,'afterDebt','new-payment',28],[28,'payBlank','amount:50.000',29.5],
[29.5,'pay','balance-preview'],[31.5,'pay','save-payment',33],
[33,'paid',[22,194,346,104]],[35.5,'paid',[25,387,340,188],38.5,'go:w02'],
[38.5,'afterPay','go:w08',40],[40,'history','double'],[43,'history','private-balance',45.5,'close-private'],
[45.5,'remind','radio-option',47.5,'reminder-choice'],[47.5,'draft','reminderDraft',50,'keep-reminder-draft'],
[50,'message',[21,394,348,176]],
[52.5,'error','audit-box'],[53.5,'error',[20,371,350,283],55.5,'propose-correction'],
[55.5,'switch','select-operator:thao',57.5,'switch-operator'],
[57.5,'approve','comparison'],[59.5,'approve','approve-correction',61],
[61,'fixed','transaction'],
[63,'queue','sync-hero',65,'go:w13'],[65,'duplicate',[20,342,350,286]],[66.5,'duplicate','keep-both',68],
[68,'synced','sync-hero'],[69.5,'menu','go:w20',71],[71,'privacy',[20,241,350,223],73,'go:w19'],
[73,'backup','export-backup',75],[75,'copy','backup-card',76.5,'go:w18'],
[76.5,'restore','backup-card',78.5,'restore-backup'],[78.5,'confirm','dialog',80.5,'btn'],
[80.5,'day','day-block'],[82.5,'day','day-block#1'],[85,'day','summary-primary',86.5,'summary-entries'],[86.5,'entries','dialog']
];
const scenes=[
[0,0,'market'],[4,2,'reveal'],
[6,0,'book','Find the|customer.','Check the note by her name.'],
[11.5,3,'key','Hidden|by default.','Tap to see the balance.'],
[14.5,0,'scale','Two crates.|180,000 ₫.','The buyer pays 80,000 ₫ now.'],
[18,1,'slip','100,000 ₫|on credit.','Only the unpaid part.'],
[20.5,1,'pencil','Save failed.','Retry without retyping.'],
[23,2,'stamp','Saved|offline.','She now owes 300,000 ₫.'],
[26.5,0,'buyer','A repayment.','The buyer hands Thảo|another 50,000 ₫.'],
[29.5,0,'cash','50,000 ₫|paid back.','Check the new balance.'],
[33,2,'receipt','250,000 ₫|left to pay.','The receipt shows who|recorded the payment and when.'],
[38.5,3,'pair','Check it|together.','Only her transactions|are visible.'],
[45.5,0,'draft','A private|reminder.','No signal? Save a draft.'],
[50,3,'letter','Back online.','Review before sending.'],
[52.5,1,'helper','Hiếu spots|a mistake.','He flags Chị Hai’s entry.'],
[55.5,1,'owner','Thảo signs in.','The owner reviews the change.'],
[57.5,2,'slip','150,000 ₫|to 100,000 ₫.','Thảo checks the reason.'],
[61,2,'stamp','Corrected.','History preserved.'],
[63,3,'fish','Bảy’s|fish stall.','Two phones, two entries.'],
[65,3,'tags','One sale|or two?','Bảy checks and keeps both.'],
[68,2,'sync','All synced.',''],
[69.5,0,'key','Privacy|settings.','Hide balances in alerts|and customer lists.'],
[73,0,'book','Back it up.','Thảo saves a copy.'],
[76.5,3,'folder','Restore|a backup.','Check the stall and date.'],
[80.5,2,'scale','180,000 ₫|in sales.','Two crates of tomatoes.'],
[82.5,2,'cash','130,000 ₫|collected.','80,000 ₫ plus 50,000 ₫.'],
[85,2,'receipt','350,000 ₫|still owed.','Across all customers.'],
[88,2,'finish']
]
function bounds(name,target){
 if(Array.isArray(target))return target; if(target==='double'){const [a,b]=areas[name].transaction;return [a[0],a[1],a[2],a[3]+b[3]]}
 const [k,i=0]=target.split('#');return areas[name][k][i]
}
const wipe=[4,6,11.5,14.5,23,26.5,33,38.5,45.5,52.5,57.5,63,69.5,76.5,80.5,88]
const plan={fps:30,bpm:120,frames:2700,framesPerBeat:15,offset:0,beats:Array.from({length:180},(_,i)=>i*15),halfBeats:Array.from({length:360},(_,i)=>Math.round(i*7.5)),hits:{reveal:120,brand:2640},retimes:[],shots:scenes.map(([x,,shot,title],i)=>({frame:x*30,endExclusive:30*(scenes[i+1]?.[0]||90),shot,title,transition:wipe.includes(x)?'ink sweep':'match cut'})),fullPhone:{start:180,endExclusive:2640,cues:cues.map(([s,name,target,tap,tapTarget=target])=>({frame:30*s,name,screen:scr[name].code,target:bounds(name,target),tapFrame:tap?tap*30:undefined,tapBox:tap?bounds(name,tapTarget):undefined}))}}
for(const v of plan.fullPhone.cues)if(!v.target||v.tapFrame&&!v.tapBox)throw Error(JSON.stringify(v))
if(new Set(plan.fullPhone.cues.map(x=>x.screen)).size!==22)throw Error('missing screen')
if(require.main===module)fs.writeFileSync('edit-plan.json',JSON.stringify(plan,null,2))
module.exports={plan,scenes,wipe}
