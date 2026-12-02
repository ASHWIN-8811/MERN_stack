import { Link } from "react-router-dom";
import { CheckSquare } from "lucide-react";

function BrandLogo({ to = "/" }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2 text-lg font-bold text-blue-600"
    >
      <CheckSquare className="size-5 text-blue-600" />
      <span>PulseWorks-AI</span>
    </Link>
  );
}

export default BrandLogo;
