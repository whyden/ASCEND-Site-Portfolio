export function Chassis({ keys = false }: { keys?: boolean }) {
  return (
    <div className="chassis" aria-hidden="true">
      <div className="rear" />
      <div className="case-wall north" />
      <div className="case-wall south" />
      <div className="case-wall west" />
      <div className="case-wall east" />
      {keys && <div className="volume-keys" />}
    </div>
  );
}
