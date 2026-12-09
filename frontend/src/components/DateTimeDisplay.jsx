import { useEffect, useState } from "react";

function DateTimeDisplay() {
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(new Date());
    }, 60_000);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <time
      dateTime={currentTime.toISOString()}
      aria-label="Current date and time"
      className="ml-7 text-[10px] leading-none text-gray-500"
    >
      {currentTime.toLocaleString(undefined, {
        dateStyle: "short",
        timeStyle: "short",
      })}
    </time>
  );
}

export default DateTimeDisplay;
