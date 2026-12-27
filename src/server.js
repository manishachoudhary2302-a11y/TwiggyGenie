import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import dotenv from "dotenv";
import {load,save} from "./db.js";
import {searchRestaurants,getMenu,addToCart,viewCart,previewOrder,placeOrder,trackOrder,cancelOrder,allRestaurants} from "./commerce.js";
import {handleMcp} from "./mcp.js";
import {askGenie} from "./agent.js";
import {startSimulator} from "./simulator.js";
dotenv.config();
const app=express();app.use(cors());app.use(express.json());app.use(express.static("public"));
const secret=process.env.JWT_SECRET||"dev-only-change-this-secret";
const auth=(req,res,next)=>{try{const h=req.headers.authorization||"";const token=h.startsWith("Bearer ")?h.slice(7):"";const p=jwt.verify(token,secret);req.userId=p.sub;next();}catch{return res.status(401).json({error:"Authentication required"});}};
const tokenFor=id=>jwt.sign({sub:id},secret,{expiresIn:"30d"});
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        error: "Name, email and password are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        error: "Password must contain at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const db = load();

    if (db.users.some(u => u.email === normalizedEmail)) {
      return res.status(409).json({
        error: "Email already registered. Please log in."
      });
    }

    const user = {
      id: crypto.randomUUID(),
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 10),
      profile: {
        city: "Bengaluru",
        diet: null,
        allergens: [],
        budget: null,
        address: ""
      }
    };

    db.users.push(user);
    save(db);

    return res.status(201).json({
      token: tokenFor(user.id),
      profile: user.profile,
      name: user.name
    });

  } catch (error) {
    return res.status(500).json({
      error: "Account creation failed."
    });
  }
});
app.post("/api/auth/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
      return res.status(400).json({
        error: "Email and password are required."
      });
    }

    const db = load();
    const user = db.users.find(u => u.email === email);

    if (!user || !await bcrypt.compare(password, user.passwordHash)) {
      return res.status(401).json({
        error: "Invalid email or password."
      });
    }

    return res.json({
      token: tokenFor(user.id),
      profile: user.profile,
      name: user.name
    });

  } catch (error) {
    return res.status(500).json({
      error: "Login failed."
    });
  }
});
app.get("/api/profile",auth,(req,res)=>{const u=load().users.find(x=>x.id===req.userId);res.json(u.profile);});
app.patch("/api/profile",auth,(req,res)=>{const db=load(),u=db.users.find(x=>x.id===req.userId);u.profile={...u.profile,...req.body};save(db);res.json(u.profile);});
app.post("/api/eval/token",(req,res)=>{const p=req.body||{},db=load(),u={id:crypto.randomUUID(),email:`eval-${crypto.randomUUID()}@twiggy.local`,passwordHash:"",profile:{diet:p.diet||"veg",allergens:p.allergens||[],city:p.city||"Bengaluru",budget:p.budget??500,address:""}};db.users.push(u);save(db);res.json({token:tokenFor(u.id)});});
app.get("/api/restaurants",auth,(req,res)=>res.json(searchRestaurants({...req.query,veg:req.query.veg==="true",budget:req.query.budget?Number(req.query.budget):undefined,minRating:Number(req.query.minRating||0),maxEta:Number(req.query.maxEta||999)})));
app.get("/api/restaurants/:id/menu",auth,(req,res)=>res.json(getMenu(req.params.id,{veg:req.query.veg==="true"})));
app.get("/api/cart",auth,(req,res)=>res.json(viewCart(req.userId)));
app.post("/api/cart/items",auth,(req,res)=>{try{res.json(addToCart(req.userId,req.body));}catch(e){res.status(400).json({error:e.message});}});
app.post("/api/orders/preview",auth,(req,res)=>{try{res.json(previewOrder(req.userId));}catch(e){res.status(400).json({error:e.message});}});
app.post("/api/orders",auth,(req,res)=>{try{res.json(placeOrder(req.userId,req.body.confirmationId));}catch(e){res.status(400).json({error:e.message});}});
// Get order history for the logged-in user
app.get("/api/orders", auth, (req, res) => {
  try {
    const db = load();

    const orders = db.orders
      .filter(order => order.userId === req.userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: "Unable to fetch order history." });
  }
});
app.get("/api/orders/:id",auth,(req,res)=>{try{res.json(trackOrder(req.userId,req.params.id));}catch(e){res.status(404).json({error:e.message});}});
app.post("/api/orders/:id/cancel",auth,(req,res)=>{try{res.json(cancelOrder(req.userId,req.params.id));}catch(e){res.status(400).json({error:e.message});}});
app.post("/api/agent/chat",auth,async(req,res)=>{try{res.json(await askGenie(req.userId,String(req.body.message||"")));}catch(e){res.status(500).json({error:e.message});}});
app.all("/mcp",auth,(req,res)=>handleMcp(req,res,req.userId).catch(e=>{if(!res.headersSent)res.status(500).json({error:e.message});}));
app.get("/health",(req,res)=>res.json({ok:true,service:"Twiggy Genie",restaurants:allRestaurants().length}));
startSimulator();
const port=Number(process.env.PORT||3000);app.listen(port,()=>console.log(`Twiggy Genie running at http://localhost:${port}`));
