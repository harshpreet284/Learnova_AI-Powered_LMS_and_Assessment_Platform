import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, BookOpen, PenSquare } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getDashboardPathForRole } from "@/context/AuthContext";
import { useAuth } from "@/hooks/useAuth";
import { AuthLayout } from "@/layouts/AuthLayout";
import { cn } from "@/lib/utils";

const ROLE_OPTIONS = [
  {
    value: "student",
    label: "Student",
    note: "Learn & take quizzes",
    icon: BookOpen,
  },
  {
    value: "instructor",
    label: "Instructor",
    note: "Create courses & quizzes",
    icon: PenSquare,
  },
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "student",
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (error) setError("");
  };

  const validate = () => {
    const next = {};
    const name = form.name.trim();
    const email = form.email.trim();

    if (name.length < 2) {
      next.name = "Full name must be at least 2 characters";
    }
    if (!email) {
      next.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = "Enter a valid email address";
    }
    if (form.password.length < 8) {
      next.password = "Password must be at least 8 characters";
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = "Passwords do not match";
    }
    if (form.role !== "student" && form.role !== "instructor") {
      next.role = "Select either Student or Instructor";
    }

    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError("");

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      navigate(getDashboardPathForRole(user?.role), { replace: true });
    } catch (err) {
      if (!err.status) {
        setError(
          "Unable to reach the server. Please check that the backend is running."
        );
      } else {
        setError(err.message || "Registration failed. Please try again.");
      }
      if (Array.isArray(err.errors) && err.errors.length > 0) {
        const mapped = {};
        for (const item of err.errors) {
          if (item.field) mapped[item.field] = item.message;
        }
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join Learnova as a student or instructor."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-primary hover:text-primary-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
                aria-hidden="true"
              />
              <AlertDescription className="mt-0">{error}</AlertDescription>
            </div>
          </Alert>
        )}

        <fieldset disabled={submitting}>
          <legend className="text-sm font-medium leading-5 text-foreground">
            I am joining as
          </legend>
          <div className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {ROLE_OPTIONS.map(({ value, label, note, icon: Icon }) => {
              const selected = form.role === value;
              return (
                <label
                  key={value}
                  className={cn(
                    "cursor-pointer rounded-lg border p-3 text-left transition-colors duration-150 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1",
                    selected
                      ? "border-primary bg-primary-subtle"
                      : "border-border-strong bg-surface hover:bg-surface-subtle"
                  )}
                >
                  <input
                    type="radio"
                    name="role"
                    value={value}
                    checked={selected}
                    onChange={handleChange}
                    className="sr-only"
                  />
                  <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        selected ? "text-primary" : "text-muted-foreground"
                      )}
                      aria-hidden="true"
                    />
                    {label}
                  </span>
                  <span className="mt-1 block text-xs leading-4 text-muted-foreground">
                    {note}
                  </span>
                </label>
              );
            })}
          </div>
          {fieldErrors.role && (
            <p className="mt-1 text-xs text-destructive">{fieldErrors.role}</p>
          )}
        </fieldset>

        <div className="space-y-1.5">
          <Label htmlFor="register-name">Full name</Label>
          <Input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            disabled={submitting}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={
              fieldErrors.name ? "register-name-error" : undefined
            }
            placeholder="Enter full name"
          />
          {fieldErrors.name && (
            <p id="register-name-error" className="text-xs text-destructive">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-email">Email address</Label>
          <Input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            disabled={submitting}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "register-email-error" : undefined
            }
            placeholder="Enter email address"
          />
          {fieldErrors.email && (
            <p id="register-email-error" className="text-xs text-destructive">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-password">Password</Label>
          <Input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange}
            disabled={submitting}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password ? "register-password-error" : undefined
            }
            placeholder="At least 8 characters"
          />
          {fieldErrors.password && (
            <p
              id="register-password-error"
              className="text-xs text-destructive"
            >
              {fieldErrors.password}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-confirm-password">Confirm password</Label>
          <Input
            id="register-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={handleChange}
            disabled={submitting}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            aria-describedby={
              fieldErrors.confirmPassword
                ? "register-confirm-password-error"
                : undefined
            }
            placeholder="Re-enter your password"
          />
          {fieldErrors.confirmPassword && (
            <p
              id="register-confirm-password-error"
              className="text-xs text-destructive"
            >
              {fieldErrors.confirmPassword}
            </p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          loading={submitting}
          className="mt-2 w-full"
        >
          {submitting ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </AuthLayout>
  );
}
