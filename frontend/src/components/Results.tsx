interface ResultsProps {
  points: number[][]
  onBack: () => void
}

function Results({ points, onBack }: ResultsProps) {
  return (
    <section>
      <h1>Result</h1>

      {points.map((point, index) => (
        <p key={index}>{point.toString()}</p>
      ))}

      <button onClick={onBack}>Back to Calculator</button>
    </section>
  )
}

export default Results