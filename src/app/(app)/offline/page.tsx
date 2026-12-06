export const metadata = { title: "Offline" };
export default function Offline() {
  return (
    <div className="mx-auto max-w-xl px-5 pt-24 text-center">
      <h1 className="font-display text-4xl text-forest">You&apos;re offline.</h1>
      <p className="mt-3 text-ink-soft">Your stories aren&apos;t stored on this device for privacy, so they need a connection. Public pages you&apos;ve visited may still open.</p>
    </div>
  );
}
