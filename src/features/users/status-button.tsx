"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { setUserStatus } from "./actions";

export function StatusButton({ userId, name, current }: { userId: string; name: string; current: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const next = current === "active" ? "suspended" : "active";

  return (
    <>
      <Button size="sm" variant={next === "suspended" ? "destructive" : "outline"} className="min-h-9" onClick={() => setOpen(true)}>
        {next === "suspended" ? "Suspend" : "Reactivate"}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{next === "suspended" ? `Suspend ${name}?` : `Reactivate ${name}?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {next === "suspended" ? "They will lose access to all protected content immediately." : "They will regain access with their existing roles."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={() => start(async () => {
                const res = await setUserStatus({ user_id: userId, status: next });
                setOpen(false);
                if (res.ok) toast.success(res.message);
                else toast.error(res.message);
              })}
            >Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
