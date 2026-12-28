import { Navigate, useParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { containerPath } from '@/features/containers/container';

/** The address in the QR code. ProtectedRoute has already asked for a login. */
export default function ContainerLinkPage() {
  const { id = '' } = useParams();
  const { role } = useAuth();
  return <Navigate to={containerPath(role === 'driver' ? 'driver' : 'admin', id)} replace />;
}
