import { ChevronLeft } from "lucide-react"
import { FlowPicker } from "../../components/FlowPicker"
import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { type FlowIntensity, type LogOutput, type MoodType } from "../../types"
import { MoodPicker } from "../../components/MoodPicker"
import {SexualPicker} from "../../components/SexualPicker"
import { Medications } from "../../components/Medications"
import {Note} from "../../components/Note"
import { Button } from "@mui/material"
import { createOrUpdateLog } from "../../api/log"
import Alert from '@mui/material/Alert';
import { useNavigate, useParams } from "react-router-dom"
import { applySavedLog, useLog } from "../../api/queries"
import Spinner from "../../components/Spinner"
import { todayISO } from "../../utils/date"
export function DailyLogPage()
{
    const { date } = useParams<{ date: string }>()
    const iso = date ?? todayISO()
    const { data: existing, isPending, isError, refetch } = useLog(iso)

    // Usually instant: opening a day from the calendar reuses the month that is already loaded.
    if (isPending) {
        return <div className="flex justify-center py-16 text-[#e85d75]"><Spinner className="w-7 h-7" /></div>
    }
    // Never show an empty form when the load failed: saving it would overwrite the real entry.
    if (isError) {
        return (
            <div className="p-6 flex flex-col gap-3">
                <Alert severity="error">Couldn't load this day's log.</Alert>
                <Button variant="outlined" onClick={() => refetch()}>Try again</Button>
            </div>
        )
    }
    // key={iso}: a different day starts a fresh form. The form reads `existing` once, so a background
    // refresh can never overwrite what you are typing.
    return <LogForm key={iso} iso={iso} initial={existing ?? null} />
}

function LogForm({ iso, initial }: { iso: string, initial: LogOutput | null })
{
    const isToday = iso === todayISO()
    const displayDate = new Date(iso + 'T00:00:00').toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    const heading = isToday ? "Log for Today" : `Log for ${new Date(iso + 'T00:00:00').toLocaleDateString("en-US", { month: "long", day: "numeric" })}`

    const flowOptions: FlowIntensity[] = ["none", "spotting", "light","medium","heavy"]
    const moodOptions: MoodType[] =   ["happy","calm","energetic","focused","sad","sensitive","irritable","anxious","tired","overwhelmed"]

    const [flowIntensity, setFlowIntensity] = useState<FlowIntensity | null>(initial?.flow_entries[0]?.intensity ?? null)
    const [moods, setMoods] = useState<MoodType[]>(initial?.moods.map(item => item.mood) ?? [])
    const [sexualActivity,setSexualActivity] = useState(initial?.sexual_activity[0]?.occurred ?? false);
    const [medications,setMedications] = useState(initial?.medications[0]?.occurred ?? false);
    const [medicationsnote,setMedicationsnote] = useState(initial?.medications[0]?.note ?? "");
    const [note,setNote] = useState(initial?.notes ?? "");
    const [status, setStatus] = useState<"success" | "error" | null>(null)
    const [loading, setLoading] = useState(false)

    const Navigate = useNavigate()
    const qc = useQueryClient()

    const handleMood = (mood: MoodType) => {
    setMoods(prev =>
        prev.includes(mood)
            ? prev.filter(m => m !== mood)
            : [...prev, mood]
        )
        }
    async function handleSubmit()
    {
        const data = {
            date:iso,
            flow_intensity:flowIntensity,
            moods:moods,
            sexual_activity:sexualActivity,
            notes:note,
            medication: medications ? { occurred: true, note: medicationsnote } : null
        }
        setLoading(true)
        try {
            applySavedLog(qc, await createOrUpdateLog(data));
            setStatus("success")
            Navigate("/calendar")
        } catch {
            setStatus("error")
        } finally {
            setLoading(false)
        }

    }
    return(
        <div className="bg-[#f8f8fc] flex flex-col">
            <div className="w-full rounded-[16px] bg-white p-4">
                <div className="flex items-center gap-2">
                    <ChevronLeft 
                    onClick={()=>{
                        Navigate(-1)
                    }}
                    />
                    <div className="flex flex-col">
                        <p className="auth-heading mb-0">{heading}</p>
                        <p className="auth-subtitle mb-0">{displayDate}</p>
                    </div>
                </div>
            </div>

            <div className="log_page">
                <FlowPicker FlowIntensity={flowOptions} value={flowIntensity} onChange={setFlowIntensity} />
                <MoodPicker moodType={moodOptions} value={moods} onChange={handleMood}/>
                <SexualPicker value={sexualActivity} onChange={setSexualActivity}/>
                <Medications medication={medications} medicationsnote={medicationsnote} setMedications={setMedications} setMedicationsnote={setMedicationsnote}/>
                <Note note={note} onChange={setNote}/>
                <Button
                    onClick={handleSubmit}
                    loading={loading}
                    disabled={loading}
                    variant="contained"
                    fullWidth
                    sx={{
                        backgroundColor: "#e85d75",
                        borderRadius: "12px",
                        textTransform: "none",
                        fontWeight: 600,
                        height: 48,
                        "&:hover": { backgroundColor: "#d44d65" },
                    }}
                >Save Log</Button>
                {status === "success" && <Alert severity="success">Log Successfully Submitted!</Alert>}
                {status === "error" && <Alert severity="error">There was an error in your submission.</Alert>}
            </div> 

        </div>
    )
}