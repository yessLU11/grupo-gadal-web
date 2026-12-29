// Misma apariencia que el 404 por defecto de Next.js
export default function NoEncontrado() {
  return (
    <>
      <title>404: This page could not be found.</title>
      <div className="h-screen text-center flex items-center justify-center">
        <div>
          <style>{`body{color:#000;background:#fff;margin:0}`}</style>
          <h1 className="inline-block mr-5 pr-[23px] text-2xl font-medium align-top leading-[49px] border-r border-black/30">
            404
          </h1>
          <div className="inline-block">
            <h2 className="text-sm font-normal leading-[49px] m-0">
              This page could not be found.
            </h2>
          </div>
        </div>
      </div>
    </>
  );
}
