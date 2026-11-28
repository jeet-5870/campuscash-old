import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/Layout';
import { Button, Field, FormError } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useForm } from '../hooks';
import { email, required } from '../utils';

export default function Login() {
  const { login } = useAuth();
  const form = useForm({ email: '', password: '' }, { email, password: required }, login);

  return (
    <AuthLayout title="Log in">
      <form onSubmit={form.submit} noValidate>
        <Field label="Email" type="email" autoComplete="email" {...form.bind('email')} />
        <Field label="Password" type="password" autoComplete="current-password" {...form.bind('password')} />
        <FormError error={form.error} />
        <Button type="submit" pending={form.pending}>Log in</Button>
      </form>
      <p>New to CampusCash? <Link to="/register">Create an account</Link></p>
    </AuthLayout>
  );
}
