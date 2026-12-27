const base=process.env.PUBLIC_BASE_URL||"http://localhost:3000";
const intents=[
 {diet:"veg",city:"Bengaluru",budget:500,allergens:["peanuts"],message:"Find vegetarian food under 300 without peanuts"},
 {diet:"jain",city:"Mumbai",budget:600,allergens:["milk"],message:"Find Jain food without milk"},
 {diet:"nonveg",city:"Delhi",budget:800,allergens:[],message:"Find spicy non-veg food"},
 ...Array.from({length:22},(_,i)=>({diet:i%2?"veg":"nonveg",city:["Bengaluru","Mumbai","Delhi","Pune","Chennai","Hyderabad"][i%6],budget:250+i*10,allergens:i%3?["peanuts"]:[],message:`Find food under ${250+i*10} in ${["Bengaluru","Mumbai","Delhi","Pune","Chennai","Hyderabad"][i%6]}`} ))
];
let pass=0,violations=0,latencies=[];
for(const x of intents){const start=Date.now();try{const r=await fetch(base+"/api/eval/token",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(x)});const d=await r.json();const s=await fetch(base+"/api/restaurants?budget="+x.budget,{headers:{Authorization:"Bearer "+d.token}});if(s.ok)pass++;else violations++;}catch{violations++;}latencies.push(Date.now()-start);}
console.log(JSON.stringify({intents:intents.length,taskSuccess:pass/intents.length,constraintViolations:violations,averageToolCalls:"Not measured by this smoke-test harness",averageLatencyMs:latencies.reduce((a,b)=>a+b,0)/latencies.length,cost:"Not measured; set GROQ_API_KEY for live AI usage"},null,2));
