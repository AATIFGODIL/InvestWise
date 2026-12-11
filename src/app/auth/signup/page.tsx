// InvestWise - A modern stock trading and investment education platform for young investors

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/hooks/use-auth';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import useLoadingStore from '@/store/loading-store';
import { useThemeStore } from '@/store/theme-store';
import { cn } from '@/lib/utils';
import { motion, useAnimation } from 'framer-motion';
import AnimatedBorder from '@/components/auth/animated-border';
import { AuthShell } from '@/components/auth/auth-shell';


// A simple SVG component for the Google icon.
const GoogleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512" className="h-5 w-5 mr-2">
    <path fill="currentColor" d="M488 261.8C488 403.3 381.5 512 244 512 109.8 512 0 402.2 0 261.8 0 121.3 109.8 8.4 244 8.4c69.1 0 128.8 28.2 172.4 72.3l-66.5 64.2c-28.1-26.8-63.5-42.6-105.9-42.6-83.3 0-151.5 68.2-151.5 151.9s68.2 151.9 151.5 151.9c97.9 0 134.9-65.5 139.7-99.9H244V243.6h244v18.2z" />
  </svg>
);

export default function SignUpPage() {
  const router = useRouter();
  const { signUp, signInWithGoogle } = useAuth();
  const { showLoading } = useLoadingStore();
  const { isClearMode, theme, setTheme } = useThemeStore();
  const [isAnimationComplete, setIsAnimationComplete] = useState(false);
  const logoControls = useAnimation();

  useEffect(() => {
    const sequence = async () => {
      // 1. Fade in AND Glow simultaneously
      await logoControls.start({
        opacity: 1,
        filter: "blur(0px) drop-shadow(0 0 20px hsl(var(--primary) / 0.8)) drop-shadow(0 0 40px hsl(var(--primary) / 0.6))",
        transition: { duration: 1.0, ease: "easeOut", delay: 0.2 }
      });
      // 2. Glow fade out bit by bit
      await logoControls.start({
        filter: "blur(0px) drop-shadow(0 0 0px transparent)",
        transition: { duration: 2.0, ease: "easeOut" }
      });
    };
    sequence();
  }, [logoControls]);

  // Force dark mode on auth pages
  useEffect(() => {
    if (theme !== 'dark') {
      setTheme('dark');
    }
  }, [theme, setTheme]);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const isLightClear = isClearMode && theme === 'light';

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match!");
      return;
    }
    setError(null);
    setIsEmailLoading(true);
    showLoading(); // Show global loading overlay immediately

    try {
      // The signUp function will handle redirection on success.
      // The loading overlay will be hidden by the layout component on navigation.
      await signUp(email, password, username);
    } catch (err: any) {
      // If there's an error, hide the loading screen and show the error message.
      setIsEmailLoading(false);
      setError(err.message);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle();
      // Redirect is handled by the useAuth hook.
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  // This function shows a loading overlay for a smoother perceived transition between pages.
  const handleNavigateToSignIn = (e: React.MouseEvent) => {
    e.preventDefault();
    showLoading();
    router.push('/auth/signin');
  };


  return (
    <AuthShell>
      <motion.div
        initial={{ opacity: 0, scale: 0.8, rotateY: 180 }}
        animate={{ opacity: 1, scale: 1, rotateY: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        onAnimationComplete={() => setIsAnimationComplete(true)}
        className="relative z-10 mx-auto flex w-full max-w-[480px] flex-col items-center"
        style={{ perspective: "1000px" }}
      >
        {/* Logo outside card with glow effect */}
        <motion.div
          initial={{ opacity: 0, filter: "blur(10px) drop-shadow(0 0 0px transparent)" }}
          animate={logoControls}
          className="relative mb-5"
        >
          <Image
            src="/Investwise.PNG"
            alt="InvestWise Logo"
            width={260}
            height={70}
            priority
            className="object-contain rounded-full"
          />
        </motion.div>
        <Card
          className={cn(
            "w-full relative",
            isClearMode
              ? isLightClear
                ? "bg-card/60 ring-1 ring-white/10"
                : "bg-white/10 ring-1 ring-white/60"
              : ""
          )}
          // COPY-THIS: For the glass look (backdrop filter)
          style={{ backdropFilter: isClearMode ? "blur(16px)" : "none" }}
        >
          {isAnimationComplete && <AnimatedBorder />}
          <CardHeader className="space-y-2 px-8 pt-8">
            <h1 className="text-3xl font-semibold leading-none tracking-tight">Create an Account</h1>
            <CardDescription className="text-base">
              Join InvestWise to start your investment journey today.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 px-8">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Sign-Up Failed</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-2">
              <Button variant="outline" onClick={handleGoogleSignIn} disabled={isEmailLoading || isGoogleLoading} className="h-12 w-full text-base">
                {isGoogleLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <GoogleIcon /> Continue with Google
                  </>
                )}
              </Button>
            </div>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-sm uppercase">
                <span className={cn("px-2 text-muted-foreground", isClearMode && !isLightClear ? "bg-card" : "bg-background")}>Or continue with</span>
              </div>
            </div>
            <form onSubmit={handleEmailSignUp} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="username" className="text-base">Username</Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="your_username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="h-12 px-4 text-base"
                  disabled={isEmailLoading || isGoogleLoading}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email" className="text-base">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 px-4 text-base"
                  disabled={isEmailLoading || isGoogleLoading}
                />
              </div>
              {/* Side by side from sm up, so the larger card still fits a laptop screen unscaled. */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="password" className="text-base">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-12 pl-4 pr-12 text-base"
                      disabled={isEmailLoading || isGoogleLoading}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 text-muted-foreground hover:bg-transparent"
                      onClick={() => setShowPassword(prev => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </Button>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="confirm-password" className="text-base">Confirm Password</Label>
                  <div className="relative">
                    <Input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="h-12 pl-4 pr-12 text-base"
                      disabled={isEmailLoading || isGoogleLoading}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 text-muted-foreground hover:bg-transparent"
                      onClick={() => setShowConfirmPassword(prev => !prev)}
                      aria-label={showConfirmPassword ? "Hide confirmed password" : "Show confirmed password"}
                      aria-pressed={showConfirmPassword}
                    >
                      {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </Button>
                  </div>
                </div>
              </div>
              <div className="text-sm text-muted-foreground">
                By creating an account, you agree to our{" "}
                <Link href="#" className="underline">
                  Terms and Conditions
                </Link>
                .
              </div>
              <Button type="submit" className="h-12 w-full text-base" disabled={isEmailLoading || isGoogleLoading}>
                {isEmailLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  'Create Account'
                )}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="px-8 text-center text-base">
            Already have an account?&nbsp;
            <Link href="/auth/signin" className="underline" onClick={handleNavigateToSignIn}>
              Sign In
            </Link>
          </CardFooter>
        </Card>
      </motion.div>
    </AuthShell>
  );
}
