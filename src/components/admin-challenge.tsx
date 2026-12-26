"use client";
import type { Tables } from "@/lib/database.types";
import { ChallengeForm } from "./admin";
import { Modal } from "./form";
export const ChallengeModal = ({ c }: { c: Tables<"challenges"> | null }) => <Modal trigger={c ? "Edit" : "New challenge"} label={c ? `Edit ${c.title}` : undefined} variant={c ? "outline" : "primary"} size={c ? "sm" : "md"} title={c ? "Edit challenge" : "New challenge"}>{(close) => <ChallengeForm c={c} onDone={close} />}</Modal>;
