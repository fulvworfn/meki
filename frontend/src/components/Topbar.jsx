import { useNavigate } from 'react-router-dom';

export default function Topbar({ title, back, action }) {
  const navigate = useNavigate();
  return (
    <div className="page-topbar">
      <div className="side">
        {back && (
          <button className="icon-btn" onClick={() => navigate(back === true ? -1 : back)} aria-label="Volver">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
        {title && <h1 className="display">{title}</h1>}
      </div>
      <div className="side">{action}</div>
    </div>
  );
}
