export function runBankers(
  available: number[],
  max: number[][],
  allocation: number[][]
) {
  const numProcesses = max.length;
  const numResources = available.length;

  // Calculate the Need matrix
  const need = max.map((row, i) =>
    row.map((val, j) => val - allocation[i][j])
  );

  const work = [...available];
  const finish = new Array(numProcesses).fill(false);
  const safeSequence: number[] = [];
  const steps: string[] = []; // To show the work table in the UI

  let count = 0;
  while (count < numProcesses) {
    let found = false;

    for (let p = 0; p < numProcesses; p++) {
      if (!finish[p]) {
        // Check if process p can be allocated
        let canAllocate = true;
        for (let r = 0; r < numResources; r++) {
          if (need[p][r] > work[r]) {
            canAllocate = false;
            break;
          }
        }

        if (canAllocate) {
          // Allocate resources
          for (let r = 0; r < numResources; r++) {
            work[r] += allocation[p][r];
          }
          finish[p] = true;
          safeSequence.push(p);
          steps.push(`P${p} runs. Work becomes [${work.join(', ')}]`);
          found = true;
          count++;
        }
      }
    }

    if (!found) {
      return { safe: false, sequence: [], steps };
    }
  }

  return { safe: true, sequence: safeSequence, steps };
}