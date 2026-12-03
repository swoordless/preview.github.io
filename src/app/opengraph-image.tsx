import { ImageResponse } from "next/og";

export const alt = "Foldren — precision-printed phone cases, made to order";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Default social share image. Drawn rather than photographed so it stays in
 * sync with the brand without depending on a remote asset.
 */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#ffffff",
          padding: "60px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
            }}
          >
            <span
              style={{
                fontSize: 30,
                lineHeight: 1,
                letterSpacing: "-0.045em",
                fontWeight: 700,
                color: "#1e1e1c",
              }}
            >
              Foldren.
            </span>
            <div
              style={{
                alignSelf: "stretch",
                marginTop: 8,
                height: 4,
                background: "#1e1e1c",
              }}
            />
          </div>
          <span
            style={{
              fontSize: 15,
              letterSpacing: "0.22em",
              color: "#777777",
            }}
          >
            CASES, CONSIDERED.
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              maxWidth: 640,
            }}
          >
            <span
              style={{
                fontSize: 86,
                lineHeight: 0.96,
                letterSpacing: "-0.05em",
                fontWeight: 500,
                color: "#181818",
              }}
            >
              The object
            </span>
            <span
              style={{
                fontSize: 86,
                lineHeight: 0.96,
                letterSpacing: "-0.05em",
                fontWeight: 500,
                color: "#181818",
              }}
            >
              you hold most.
            </span>
            <span
              style={{
                marginTop: 30,
                fontSize: 21,
                lineHeight: 1.45,
                color: "#777777",
                maxWidth: 520,
              }}
            >
              Precision-printed phone cases, made to order,
              shipped with tracking to the countries we serve.
            </span>
          </div>

          <div
            style={{
              display: "flex",
              position: "relative",
              width: 330,
              height: 350,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 6,
                top: 34,
                width: 138,
                height: 276,
                borderRadius: 26,
                background: "linear-gradient(155deg, #b9c6e8 0%, #6f83b5 100%)",
                transform: "rotate(-12deg)",
                display: "flex",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 92,
                top: 8,
                width: 146,
                height: 292,
                borderRadius: 28,
                background: "linear-gradient(155deg, #efe9dc 0%, #c9bda6 100%)",
                transform: "rotate(2deg)",
                display: "flex",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 186,
                top: 42,
                width: 138,
                height: 276,
                borderRadius: 26,
                background: "linear-gradient(155deg, #3a3a37 0%, #161614 100%)",
                transform: "rotate(13deg)",
                display: "flex",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 14,
                  top: 14,
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: "rgba(255,255,255,0.08)",
                  display: "flex",
                }}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            borderTop: "1px solid #e7e5e0",
            paddingTop: 22,
            fontSize: 14,
            color: "#777777",
          }}
        >
          <span>foldren.store</span>
          <span>Printed to order · Tracked delivery</span>
        </div>
      </div>
    ),
    size,
  );
}
