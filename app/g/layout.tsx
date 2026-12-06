import { cormorant } from "@/templates/undangan/_shared/fonts";

export default function GuestLayout({ children }: LayoutProps<"/g">) {
  return <div className={`${cormorant.variable} contents`}>{children}</div>;
}
