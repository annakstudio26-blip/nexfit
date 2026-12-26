"use client";
import { logWeight } from "@/actions/tracking";
import { ActionForm, Input, Modal, Submit } from "./form";
export function WeightForm({ unit, current, today, dark }: { unit: string; current: number; today: string; dark?: boolean }) {
  return <Modal trigger="Log weight" title="Log your weight" size="sm" variant={dark ? "onDark" : "dark"}>{(close) => <ActionForm action={logWeight} noValidate className="grid gap-4" onDone={close}><Input label="Weight" name="weight" type="number" suffix={unit} defaultValue={current} autoFocus /><Input label="Date" name="recorded_on" type="date" defaultValue={today} max={today} hint="Logging the same day twice replaces the earlier entry." /><Submit>Save weight</Submit></ActionForm>}</Modal>;
}
