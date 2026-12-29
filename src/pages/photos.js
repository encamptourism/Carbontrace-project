import { PHOTOS } from "@/lib/photos";
import Photo from "@/components/Photo";
import { Title } from "@/components/ui";

export default function Photos() {
  return (
    <div className="wrap page">
      <Title>Photo credits</Title>
      <h1>Photo credits</h1>
      <p className="lead">These photographers share their work under open licences. The photos show the region and the kind of work, not the registered projects themselves. We cropped and resized them.</p>
      <ul className="credits">
        {Object.entries(PHOTOS).map(([id, p]) => (
          <li key={id}><div><Photo id={id} sizes="400px" /></div><strong>{p.place}</strong><p>{p.by}, <a href={p.licenceUrl}>{p.licence}</a>. <a href={p.page}>Original<span className="sr"> of {p.place}</span></a></p></li>
        ))}
      </ul>
    </div>
  );
}
