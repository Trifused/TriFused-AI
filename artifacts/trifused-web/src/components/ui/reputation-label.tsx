export function ReputationLabel({ status }: { status: string | null }) {
  const verified = status === "clean" || status === "listed";
  return (
    <div>
      <span className="text-muted-foreground">Web hosting IP reputation:</span>
      <p className={status === "clean" ? "text-green-400" : "text-amber-400"}>
        {status === "clean" ? "Not listed on checked blocklists" :
          status === "listed" ? "Hosting IP listed — review details" : "Unable to verify — rescan"}
      </p>
      <p className="text-xs text-muted-foreground">
        {verified ? "Hosting IP only; not a website safety or outgoing email verdict." :
          "A failed or historical lookup is not a blacklist listing."}
      </p>
    </div>
  );
}
