type BlankNotesSlideProps = {
  slideNumber: number;
  notesNumber?: number;
  tableRows: number;
  tableColumns: number;
  showTable: boolean;
};

export default function BlankNotesSlide({
  slideNumber,
  notesNumber = 1,
  tableRows,
  tableColumns,
  showTable,
}: BlankNotesSlideProps) {
  const truthAssignments = [
    ["T", "T"],
    ["T", "F"],
    ["F", "T"],
    ["F", "F"],
  ];
  const totalTableRows = tableRows + 1;
  const cells = Array.from({ length: totalTableRows * tableColumns });

  return (
    <article className="slide blank-notes-slide" aria-label="Blank notes canvas">
      <header>
        <p>
          NOTES {notesNumber} · SLIDE {String(slideNumber).padStart(2, "0")}
        </p>
      </header>
      {showTable && (
        <section
          className="scratch-truth-table"
          aria-label={`Blank truth table with ${tableRows} truth rows and ${tableColumns} columns; the first columns are p and q`}
        >
          <div className="scratch-truth-table-heading">
            <div>
              <span>TRUTH TABLE</span>
              <strong>Build the cases. Test the claim.</strong>
            </div>
            <p>
              {tableRows} × {tableColumns}
            </p>
          </div>
          <div
            className="scratch-truth-table-grid"
            style={{
              gridTemplateColumns: `repeat(${tableColumns}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${totalTableRows}, minmax(0, 1fr))`,
            }}
            aria-hidden="true"
          >
            {cells.map((_, cellIndex) => {
              const row = Math.floor(cellIndex / tableColumns);
              const column = cellIndex % tableColumns;
              return (
                <span
                  key={cellIndex}
                  className={`scratch-truth-table-cell${
                    row === 0 ? " is-header" : ""
                  }${column === 0 ? " is-first-column" : ""}`}
                >
                  {row === 0
                    ? column === 0
                      ? "p"
                      : column === 1
                        ? "q"
                        : ""
                    : (truthAssignments[row - 1]?.[column] ?? "")}
                </span>
              );
            })}
          </div>
        </section>
      )}
    </article>
  );
}
