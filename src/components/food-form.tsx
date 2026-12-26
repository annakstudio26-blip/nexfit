"use client";
import { Plus } from "lucide-react";
import { useState } from "react";
import { addWater, logFood } from "@/actions/tracking";
import type { Tables } from "@/lib/database.types";
import { MEALS } from "@/lib/labels";
import { ActionButton, ActionForm, Input, Modal, Select, Submit } from "./form";

type Food = Pick<Tables<"foods">, "name" | "serving" | "kcal" | "protein_g" | "carbs_g" | "fat_g">;
export function FoodForm({ foods, date, meal }: { foods: Food[]; date: string; meal: keyof typeof MEALS }) {
  return <Modal trigger={<><Plus className="size-4" aria-hidden />Add food</>} label={`Add food to ${MEALS[meal].toLowerCase()}`} size="sm" title="Add food">{(close) => <Inner foods={foods} date={date} meal={meal} close={close} />}</Modal>;
}
function Inner({ foods, date, meal, close }: { foods: Food[]; date: string; meal: string; close: () => void }) {
  const [q, setQ] = useState(""), [pick, setPick] = useState<Food | null>(null), [own, setOwn] = useState(false), [n, setN] = useState("1");
  const hits = foods.filter((f) => f.name.toLowerCase().includes(q.trim().toLowerCase())), s = Number(n) || 0;
  if (!pick && !own) return (
    <div><label htmlFor="fq" className="mb-1.5 block font-medium">Find a food</label><input id="fq" type="search" className="field" value={q} onChange={(e) => setQ(e.target.value)} autoFocus placeholder="Oats, chicken, rice" />
      <ul className="mt-3 max-h-72 overflow-y-auto border-y border-line">{hits.map((f) => <li key={f.name}><button type="button" className="flex min-h-12 w-full items-center justify-between gap-3 border-b border-line px-1 py-2 text-left hover:bg-black/4" onClick={() => setPick(f)}><span><span className="block font-semibold">{f.name}</span><span className="text-sm text-muted">{f.serving}</span></span><span className="num text-muted">{f.kcal} kcal</span></button></li>)}{!hits.length && <li className="py-4 text-muted">Not in our list. Add it with the values from its label.</li>}</ul>
      <button type="button" className="mt-4 font-semibold text-moss underline underline-offset-4" onClick={() => setOwn(true)}>Enter my own food</button></div>);
  return (
    <ActionForm action={logFood} noValidate className="grid gap-4" onDone={close}><input type="hidden" name="logged_on" value={date} /><Select label="Meal" name="meal" options={MEALS} defaultValue={meal} />
      {pick ? <><p><strong>{pick.name}</strong><br /><span className="text-muted">One serving is {pick.serving}</span></p>{(["kcal", "protein_g", "carbs_g", "fat_g"] as const).map((k) => <input key={k} type="hidden" name={k} value={pick[k]} />)}<input type="hidden" name="food_name" value={pick.name} /></>
        : <><Input label="Food" name="food_name" defaultValue={q} maxLength={120} /><Input label="Calories per serving" name="kcal" type="number" suffix="kcal" /><div className="grid grid-cols-3 gap-3"><Input label="Protein" name="protein_g" type="number" suffix="g" /><Input label="Carbs" name="carbs_g" type="number" suffix="g" /><Input label="Fat" name="fat_g" type="number" suffix="g" /></div></>}
      <Input label="Servings" name="servings" type="number" value={n} onChange={(e) => setN(e.target.value)} />
      {pick && <p className="num rounded-control bg-pistachio-soft px-4 py-3">About {Math.round(pick.kcal * s)} kcal, {Math.round(pick.protein_g * s)} g protein, {Math.round(pick.carbs_g * s)} g carbs, {Math.round(pick.fat_g * s)} g fat</p>}
      <div className="flex justify-between gap-3"><button type="button" className="font-semibold underline underline-offset-4" onClick={() => { setPick(null); setOwn(false); }}>Back to the list</button><Submit>Add food</Submit></div></ActionForm>);
}
export function WaterButtons({ date }: { date: string }) {
  return <div className="flex flex-wrap gap-2">{[250, 500, 750].map((ml) => <ActionButton key={ml} variant="primary" size="md" action={addWater.bind(null, date, ml)}><Plus className="size-4" aria-hidden />{ml} ml</ActionButton>)}<ActionButton variant="onDark" size="md" action={addWater.bind(null, date, -250)}>Remove 250 ml</ActionButton></div>;
}
