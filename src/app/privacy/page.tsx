import Link from "next/link";
import { Logo } from "@/components/ui";
export const metadata = { title: "Who can see your data" };
const rows = [
  ["Weight, measurements, height, date of birth", "Only you"], ["Progress photos", "Only you, through links that expire"], ["Food and water log", "Only you"], ["Workout history", "Only you"],
  ["Conversations with the coach", "You. Your messages, goals and recent training are sent to the AI provider to write the answer"], ["Name, username, photo and bio", "Members, unless you set your profile to private"],
  ["Workout totals", "Nobody, followers or everyone; you choose"], ["Posts", "Nobody, followers or everyone; you choose for each post"], ["Challenge scores", "Other participants. Private profiles appear without a name"],
];
export default function Page() {
  return (
    <main className="mx-auto max-w-2xl p-6 py-14"><Link href="/" aria-label="NEXFIT, start page"><Logo /></Link><h1 className="display mt-10 text-4xl">Who can see your data</h1>
      <p className="mt-3 text-muted">These rules are enforced by the database for every request. NEXFIT administrators can manage accounts and moderate posts, but cannot open your body data, food log or photos in the app.</p>
      <table className="mt-8 w-full text-left"><thead><tr className="border-b border-ink"><th scope="col" className="py-2 pr-4">What</th><th scope="col" className="py-2">Who sees it</th></tr></thead><tbody>{rows.map(([a, b]) => <tr key={a} className="border-b border-line align-top"><th scope="row" className="py-3 pr-4 font-medium">{a}</th><td className="py-3 text-muted">{b}</td></tr>)}</tbody></table>
      <p className="mt-6 text-muted">You can delete your account and everything in it from your profile settings at any time.</p></main>
  );
}
