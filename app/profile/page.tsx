import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Header } from "@/components/Header";
import { ProfileForm } from "@/components/profile/ProfileForm";

export default async function ProfilePage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <>
        <Header />
        <main className="font-inter mx-auto max-w-2xl px-4 pt-8 pb-12">
          <div className="brutal-card p-8 text-center">
            <p className="font-bold">
              Profile opens once Clerk keys are configured in{" "}
              <code>.env.local</code>.
            </p>
          </div>
        </main>
      </>
    );
  }

  const { userId } = await auth();
  if (!userId) redirect("/sign-in?next=/profile");

  return (
    <>
      <Header />
      <main className="font-inter mx-auto max-w-2xl px-4 pt-8 pb-12">
        <h1 className="text-4xl font-black">My profile</h1>
        <p className="mt-1 mb-6 font-medium">
          Everything students see about you — name, college, skills, your
          about-me, portfolio links and photo. Sign out anytime from the
          avatar menu in the nav.
        </p>
        <ProfileForm />
      </main>
    </>
  );
}
