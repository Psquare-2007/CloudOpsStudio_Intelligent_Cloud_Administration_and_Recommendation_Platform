import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import "./BackButton.css";

export default function BackButton() {
  const navigate = useNavigate();

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <div className="back-button-wrapper">
      <button
        type="button"
        className="back-to-dashboard"
        onClick={handleBack}
      >
        <ArrowLeft size={18} />
        <span>Back to Dashboard</span>
      </button>
    </div>
  );
}