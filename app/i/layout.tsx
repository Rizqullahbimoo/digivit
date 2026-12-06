import { cormorant } from "@/templates/undangan/_shared/fonts";

export default function PublicInvitationLayout({ children }: LayoutProps<"/i">) {
  return <div className={`${cormorant.variable} contents`}>{children}</div>;
}
