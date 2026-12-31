/* One continuous line that draws a little house with a cat sitting inside. */
const LOGO_PATH =
  "M 289 335 C 308 337 330 327 331 303 L 331 186 C 331 178 336 172 346 171 L 358 169 C 367 168 370 159 363 153 L 317 98 L 317 64 C 317 58 313 55 307 55 L 294 55 C 288 55 284 58 284 64 L 284 87 L 224 52 C 216 46 208 46 200 52 L 56 152 C 49 156 47 164 53 169 C 55 171 58 172 62 172 L 72 173 C 78 174 82 179 82 186 L 82 320 C 82 331 90 338 102 338 L 136 338 C 150 338 157 326 152 310 C 146 286 141 262 142 236 C 144 196 155 160 170 130 L 172 118 C 173 112 179 111 182 115 L 196 128 C 199 131 204 131 207 128 L 226 112 C 229 109 234 110 235 115 L 242 134 C 246 146 245 158 238 165 C 232 171 224 174 214 174 C 230 179 252 197 268 224 C 280 246 284 272 278 296 C 270 322 244 336 214 330 C 196 326 186 308 188 288 C 190 268 205 258 219 265 C 233 272 235 294 222 306 C 211 316 193 318 180 331";

export function LogoMark({ size = 44 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 400 400"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={14}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-primary"
      aria-hidden
    >
      <path d={LOGO_PATH} />
    </svg>
  );
}
