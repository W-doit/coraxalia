/** Song titles stay as written on the score, in every interface language. */
export default function ScoreTitle({
  children,
  className = "",
  as: Tag = "span",
  ...props
}) {
  return (
    <Tag
      translate="no"
      className={`notranslate ${className}`.trim()}
      {...props}
    >
      {children}
    </Tag>
  );
}

export const KEEP_SCORE_TITLE = {
  translate: "no",
  className: "notranslate",
};
