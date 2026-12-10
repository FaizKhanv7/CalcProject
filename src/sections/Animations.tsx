const videos = [
  { file: 'derivatives', title: 'From function to derivatives', caption: 'The quintic, then its first and second derivatives.' },
  { file: 'integration', title: 'From second derivative to function', caption: 'Two integrations recover the original once both constants match.' },
];

export default function Animations() {
  return (
    <section className="section" id="animations" aria-labelledby="animations-title">
      <div className="section-heading">
        <h2 id="animations-title">Animations</h2>
      </div>
      <div className="animations">
        {videos.map(({ file, title, caption }) => {
          const path = import.meta.env.BASE_URL + 'animations/' + file;
          return (
            <figure key={file}>
              <video
                aria-label={title}
                width={3840}
                height={2160}
                poster={path + '.webp'}
                controls
                playsInline
                preload="none"
              >
                <source src={path + '.mp4'} type="video/mp4" />
                <a href={path + '.mp4'}>Download {title.toLowerCase()}</a>
              </video>
              <figcaption>
                <h3>{title}</h3>
                <p>{caption}</p>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
