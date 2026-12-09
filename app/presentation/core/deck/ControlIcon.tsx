export function ControlIcon({ name }: { name: string }) {
  return (
    <img
      className="control-icon"
      src={`/icons/${name}.svg`}
      alt=""
      aria-hidden="true"
    />
  );
}
