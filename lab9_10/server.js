const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const {randomBytes, randomUUID} = require('crypto');
const path = require('path');
const app = express();
const secret = process.env.JWT_SECRET || randomBytes(32).toString('hex');
const users = [{id:randomUUID(),name:'Administrator',email:'admin@lab.local',passwordHash:bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'Admin123!',10),role:'admin'}];
const products = [{id:1,name:'Keyboard',price:12000},{id:2,name:'Mouse',price:6000}];
let nextId=3;
const safe = ({passwordHash,...user}) => user;
const fail = (res,status,message) => res.status(status).json({message});
const emailOK = x => typeof x==='string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
app.use(express.json({limit:'32kb'}));
app.use(express.static(path.join(__dirname,'public')));
app.post('/api/register', (req,res)=>{
 const {name,email,password,role='customer'}=req.body || {};
 if(typeof name!=='string'||!name.trim()||!emailOK(email)||typeof password!=='string'||password.length<6||Buffer.byteLength(password)>72||!['customer','admin'].includes(role)) return fail(res,400,'Invalid name, email, password or role');
 if(role==='admin') return fail(res,403,'Public registration cannot grant admin role');
 const normalized=email.toLowerCase();
 if(users.some(u=>u.email===normalized)) return fail(res,409,'Email already registered');
 const user={id:randomUUID(),name:name.trim(),email:normalized,passwordHash:bcrypt.hashSync(password,10),role:'customer'};
 users.push(user); res.status(201).json({message:'Registered',user:safe(user)});
});
app.post('/api/login',(req,res)=>{
 const {email,password}=req.body||{};
 if(typeof email!=='string'||typeof password!=='string'||!email||!password) return fail(res,400,'Email and password required');
 const user=users.find(u=>u.email===email.toLowerCase());
 if(!user||!bcrypt.compareSync(password,user.passwordHash)) return fail(res,401,'Invalid email or password');
 const token=jwt.sign({sub:user.id,role:user.role},secret,{algorithm:'HS256',expiresIn:'1h'});
 res.json({message:'Logged in',token,user:safe(user)});
});
function authenticate(req,res,next){
 const match=/^Bearer ([^\s]+)$/i.exec(req.get('Authorization')||'');
 if(!match) return fail(res,401,'Bearer token required');
 try{const payload=jwt.verify(match[1],secret,{algorithms:['HS256']});const user=users.find(u=>u.id===payload.sub);if(!user) return fail(res,401,'User not found');req.user=safe(user);next();}catch{ return fail(res,401,'Invalid or expired token'); }
}
function authorize(role){return (req,res,next)=>req.user.role===role?next():fail(res,403,'Insufficient permissions');}
app.get('/api/profile',authenticate,(req,res)=>res.json({user:req.user}));
app.get('/api/products',(req,res)=>res.json(products));
const validProduct = b => b && typeof b.name==='string' && b.name.trim() && typeof b.price==='number' && Number.isFinite(b.price) && b.price>=0;
app.post('/api/products',authenticate,authorize('admin'),(req,res)=>{
 if(!validProduct(req.body))return fail(res,400,'Name and non-negative numeric price required');
 const product={id:nextId++,name:req.body.name.trim(),price:req.body.price};products.push(product);res.status(201).json(product);
});
function findProduct(req,res,next){if(!/^\d+$/.test(req.params.id)||!Number.isSafeInteger(Number(req.params.id)))return fail(res,400,'Invalid product ID');req.index=products.findIndex(p=>p.id===Number(req.params.id));if(req.index<0)return fail(res,404,'Product not found');next();}
app.put('/api/products/:id',authenticate,authorize('admin'),findProduct,(req,res)=>{if(!validProduct(req.body))return fail(res,400,'Name and non-negative numeric price required');const product=products[req.index];Object.assign(product,{name:req.body.name.trim(),price:req.body.price});res.json(product);});
app.delete('/api/products/:id',authenticate,authorize('admin'),findProduct,(req,res)=>{const [product]=products.splice(req.index,1);res.json({message:'Deleted',product});});
app.use('/api',(req,res)=>fail(res,404,'Route not found'));
app.use((err,req,res,next)=>{if(err.type==='entity.parse.failed')return fail(res,400,'Invalid JSON');if(err.type==='entity.too.large')return fail(res,413,'Payload too large');console.error(err);return fail(res,500,'Internal server error');});
app.listen(process.env.PORT||3000,'127.0.0.1',()=>console.log('Open http://localhost:'+(process.env.PORT||3000)));
