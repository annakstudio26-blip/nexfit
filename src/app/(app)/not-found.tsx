import { LinkButton } from "@/components/ui";
export default function NotFound() { return <div className="grid max-w-md gap-4 py-10"><h1 className="display text-3xl">We could not find that</h1><p className="text-muted">It may have been removed, or it is private.</p><LinkButton href="/home" className="justify-self-start">Go to Home</LinkButton></div>; }
