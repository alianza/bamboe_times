import { DogIcon } from 'lucide-react';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import LanguageSelect from '@/appComponents/forms/LanguageSelect';

type AuthCardProps = {
  title?: string;
  description: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
};

/**
 * Centered card for the sign in, sign up & password pages
 */
function AuthCard({ title = 'Bamboe Times', description, footer, children }: AuthCardProps) {
  return (
    <main className="relative flex flex-1 items-center justify-center p-4 pt-18">
      <div className="absolute top-4 right-4">
        <LanguageSelect compact />
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <DogIcon className="mx-auto size-10 text-primary" />
          <CardTitle className="text-xl">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        {children}
        {footer && <CardFooter className="justify-center text-sm text-muted-foreground">{footer}</CardFooter>}
      </Card>
    </main>
  );
}

export const authLinkClassName = 'font-medium text-primary underline-offset-4 hover:underline';

export default AuthCard;
