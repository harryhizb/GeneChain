import { useAuth } from "../context/AuthContext.jsx";
import { useWeb3 } from "../context/Web3Context.jsx";

export function useAuthGuard() {
  const auth = useAuth();
  const web3 = useWeb3();
  return { ...auth, ...web3 };
}

export default useAuthGuard;
