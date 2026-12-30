import analytics from "../data/analytics.json";

// Public demonstration runtime. Fictional test credentials only; no real data,
// database, cookies, persistent storage, or cross-visitor shared state.
const users = [];
const jobs = [];
const applications = [];
let active = null;
let userId = 1, jobId = 1, applicationId = 1;
const statuses = ["Applied", "Under review", "Interview scheduled", "Offer received", "Closed"];
const today = () => new Date().toISOString().slice(0,10);
const val = (value, max, required = true) => {
  if (typeof value !== "string" || value.trim().length > max || (required && !value.trim()))
    throw Error("Complete the required demo fields.");
  return value.trim();
};
export const principalExists = () => users.some(u => u.role === "principal");
const canManage = () => active?.role === "principal";
const isStaff = () => active?.role === "principal" || active?.role === "officer";
const requireOfficer = () => { if (!isStaff()) throw Error("Principal or Placement Coordinator role required."); };
const emailValue = (email) => {
  const e=val(email,180).toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.invalid$/.test(e)) throw Error("Use a fictional demo email ending in .invalid (for example: student@demo.invalid).");
  return e;
};
const makeSalt=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
const hashPassword=async(p,salt)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(salt+"\0"+p))),x=>x.toString(16).padStart(2,"0")).join("");
const assignPassword=async(u,p)=>{u.salt=makeSalt();u.hash=await hashPassword(p,u.salt);};
const safeUser=({salt,hash,...u})=>u;
async function register(data,role) {
  if(role === "principal" && principalExists()) throw Error("A Principal account already exists in this demo session.");
  const email=emailValue(data.email);
  if(users.some(u=>u.email===email))throw Error("This demo email is already registered. Sign in instead.");
  const name=val(data.name,100),department=val(data.department,100,false);
  if(typeof data.password!=="string"||data.password.length<8||data.password.length>128)throw Error("Demo password must contain 8–128 characters.");
  if(data.password!==data.confirmPassword)throw Error("Passwords do not match.");
  const u={id:userId++,role,name,email,department,skills:""};
  await assignPassword(u,data.password);
  if(role === "principal" && principalExists()) throw Error("A Principal account already exists in this demo session.");
  if(users.some(x=>x.email===email)) throw Error("This demo email is already registered.");
  users.push(u);
}
export async function api(path, method = "GET", data = {}) {

  if (path === "login" && method === "POST") {
    const email=emailValue(data.email),u=users.find(x=>x.email===email);
    const password=typeof data.password==="string" && data.password.length<=128 ? data.password : "";
    if(!u || await hashPassword(password,u.salt)!==u.hash) throw Error("Incorrect demo email or password.");
    active=u;
    return {ok:true};
  }
  if(path==="logout" && method==="POST"){active=null;return {ok:true};}
  if(path==="signup" && method==="POST"){if(active) throw Error("Sign out before registering.");if(!["student","principal"].includes(data.role))throw Error("Only the Principal may create Placement Coordinator identities.");await register(data,data.role);return {ok:true};}
  if (!active) throw Error("Sign in to continue.");
  if (path === "state" && method === "GET") {
    const apps = applications.filter(a => isStaff() || a.user_id === active.id).map(a => {
      const job = jobs.find(j => j.id === a.job_id), student = users.find(u => u.id === a.user_id);
      return {...a, company:job.company, title:job.title, student:student.name, student_email:student.email};
    }).reverse();
    return structuredClone({
      user:safeUser(active), analytics, applications:apps,
      jobs: jobs.filter(j => isStaff() || (j.open && j.deadline >= today())).slice().reverse(),
      canManageOfficers:canManage(),
      officers:canManage() ? users.filter(u=>u.role==="officer" || u.role==="principal").map(safeUser) : []
    });
  }
  if (path === "profile" && method === "PUT") {
    active.name = val(data.name, 100);
    active.department = val(data.department, 100, false);
    active.skills = val(data.skills, 300, false);
    return {ok:true};
  }
  if (path === "applications" && method === "POST") {
    if (active.role !== "student") throw Error("Only student demo roles can apply.");
    const job = jobs.find(j=>j.id===Number(data.jobId));
    if (!job || !job.open || job.deadline < today()) throw Error("This demo opportunity is closed.");
    if (applications.some(a=>a.user_id===active.id && a.job_id===job.id)) throw Error("Already applied.");
    applications.push({id:applicationId++, user_id:active.id, job_id:job.id, status:"Applied", created:new Date().toISOString()});
    return {ok:true};
  }
  requireOfficer();
  if(path === "officers" && method === "POST"){
    if (!canManage()) throw Error("Only the Principal can create Placement Coordinator accounts.");
    await register(data,"officer");
    return {ok:true};
  }
  if (path === "jobs" && method === "POST") {
    const deadline = val(data.deadline,10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || deadline < today() || Number.isNaN(Date.parse(deadline))) throw Error("Enter a valid future deadline.");
    jobs.push({id:jobId++, company:val(data.company,100), title:val(data.title,100), location:val(data.location,100), package:val(data.package,80,false), deadline, description:val(data.description,2000), open:true, created:new Date().toISOString()});
    return {ok:true};
  }
  if (/^jobs\/\d+$/.test(path) && method === "PATCH") {
    const item=jobs.find(j=>j.id===Number(path.split("/").pop()));
    if(!item || typeof data.open!=="boolean") throw Error("Invalid demo posting.");
    item.open=data.open; return {ok:true};
  }
  if (/^applications\/\d+$/.test(path) && method === "PATCH") {
    const item = applications.find(a=>a.id===Number(path.split("/").pop()));
    if(!item || !statuses.includes(data.status)) throw Error("Invalid application status.");
    item.status=data.status; return {ok:true};
  }
  throw Error("Demo action is unavailable.");
}
