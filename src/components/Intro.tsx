interface IntroProps {
  hasSave: boolean;
  onNew: () => void;
  onContinue: () => void;
}

export default function Intro({ hasSave, onNew, onContinue }: IntroProps) {
  return (
    <div className="intro" role="dialog" aria-modal="true" aria-labelledby="intro-title">
      <img className="intro-art" src="./images/kraken.webp" alt="" />
      <div className="intro-shade" aria-hidden="true" />
      <div className="intro-content">
        <p className="intro-kicker">Une odyssée maritime en trois actes</p>
        <h1 id="intro-title">La Fureur<br />du Kraken</h1>
        <p className="intro-text">
          Préparez un navire à bout de souffle, traversez une mer qui ne pardonne pas,
          puis descendez dans la Fosse. Le Kraken vous attend.
        </p>
        <div className="intro-actions">
          {hasSave && (
            <button type="button" className="btn btn-primary intro-main" onClick={onContinue} autoFocus>
              Continuer
            </button>
          )}
          <button
            type="button"
            className={`btn ${hasSave ? 'btn-quiet' : 'btn-primary'} intro-main`}
            onClick={onNew}
            autoFocus={!hasSave}
          >
            Nouvelle partie
          </button>
        </div>
        {hasSave && <p className="intro-note">Une nouvelle partie efface la sauvegarde en cours.</p>}
        <p className="intro-credits">
          Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA.<br />
          Graphismes, musique et bruitages générés par IA.
        </p>
      </div>
    </div>
  );
}
