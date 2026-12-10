/** Hiding the repeated subject changes email content, never the inbox subject line. */
export function emailContentTitle(subject: string, showSubject = true): string | null {
  return showSubject ? subject || "Account update" : null;
}

export function emailPresentationKind(showSubject: boolean): string {
  return showSubject ? "account_update" : "account_update_no_subject";
}