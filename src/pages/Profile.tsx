import { useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

const YEAR_LEVELS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year"];

export default function Profile() {
  const { user, profile, updateProfile } = useAuth();
  const { toast } = useToast();
  const isStudent = user!.role === "student";
  const [form, setForm] = useState({
    name: profile?.name ?? "",
    course: profile?.course ?? "",
    yearLevel: profile?.yearLevel ?? "",
    skills: profile?.skills ?? "",
    description: profile?.description ?? "",
    contact: profile?.contact ?? "",
  });
  const [error, setError] = useState("");

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [field]: e.target.value });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError(isStudent ? "Please enter your full name." : "Please enter your business or office name.");
      return;
    }
    setError("");
    updateProfile(form);
    toast({ title: "Profile saved", description: "Your details have been updated." });
  };

  return (
    <Layout>
      <section className="bg-gradient-maroon py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="font-display text-3xl md:text-5xl font-bold text-gold-bright">My Profile</h1>
            <p className="text-gold-muted/80 mt-4 text-lg">
              {isStudent ? "Tell hirers about yourself" : "Tell students about your business or office"}
            </p>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-background">
        <div className="container mx-auto px-4">
          <form
            onSubmit={handleSubmit}
            className="max-w-xl mx-auto bg-card rounded-2xl border border-border p-6 md:p-8 space-y-4"
          >
            {isStudent ? (
              <div>
                <Label htmlFor="profile-id">Student ID Number</Label>
                <Input id="profile-id" value={user!.idNumber ?? ""} disabled className="mt-1" />
              </div>
            ) : (
              <div>
                <Label htmlFor="profile-email">Email Address</Label>
                <Input id="profile-email" value={user!.email ?? ""} disabled className="mt-1" />
              </div>
            )}

            <div>
              <Label htmlFor="profile-name">{isStudent ? "Full Name" : "Business or Office Name"}</Label>
              <Input id="profile-name" value={form.name} onChange={set("name")} className="mt-1" />
            </div>

            {isStudent ? (
              <>
                <div>
                  <Label htmlFor="profile-course">Course</Label>
                  <Input
                    id="profile-course"
                    placeholder="BS Information Technology"
                    value={form.course}
                    onChange={set("course")}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="profile-year">Year Level</Label>
                  <Select value={form.yearLevel} onValueChange={(yearLevel) => setForm({ ...form, yearLevel })}>
                    <SelectTrigger id="profile-year" className="mt-1">
                      <SelectValue placeholder="Select year level" />
                    </SelectTrigger>
                    <SelectContent>
                      {YEAR_LEVELS.map((level) => (
                        <SelectItem key={level} value={level}>
                          {level}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="profile-skills">Skills</Label>
                  <Textarea
                    id="profile-skills"
                    placeholder="Typing, MS Excel, customer service"
                    value={form.skills}
                    onChange={set("skills")}
                    className="mt-1"
                  />
                </div>
              </>
            ) : (
              <div>
                <Label htmlFor="profile-description">Description</Label>
                <Textarea
                  id="profile-description"
                  placeholder="What your business or office does"
                  value={form.description}
                  onChange={set("description")}
                  className="mt-1"
                />
              </div>
            )}

            <div>
              <Label htmlFor="profile-contact">Contact</Label>
              <Input
                id="profile-contact"
                placeholder="Phone number or email"
                value={form.contact}
                onChange={set("contact")}
                className="mt-1"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" variant="gold" className="w-full">
              Save Profile
            </Button>
          </form>
        </div>
      </section>
    </Layout>
  );
}
