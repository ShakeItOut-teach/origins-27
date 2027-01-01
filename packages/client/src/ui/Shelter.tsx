import "./Shelter.css";

export function Shelter({ isOn }: { readonly isOn: boolean | undefined }) {
  if (isOn !== true) return null;
  return (
    <svg className="shelter" viewBox="0 0 100 100" aria-hidden="true" data-testid="shelter">
      <circle className="shelter-film" cx="50" cy="50" r="42" />
      <circle className="shelter-film" cx="50" cy="50" r="45.5" />
      <circle className="shelter-edge" cx="50" cy="50" r="48.5" />
      <path className="shelter-edge shelter-shine" d="M10.5 37.2A41.5 41.5 0 0 1 34 11.7" />
      <path className="shelter-edge" d="M84.5 73A41.5 41.5 0 0 1 75.5 82.8" />
    </svg>
  );
}
