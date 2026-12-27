import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { trackLeadSubmitted } from '@/lib/analytics';
import { toast } from 'sonner';
import { Building2, User, Mail, Phone, Hash, Truck, Send, CircleCheck as CheckCircle2, Clock, Mail as MailIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface LeadFormProps {
  onSuccess?: () => void;
  compact?: boolean;
}

export function LeadForm({ onSuccess, compact = false }: LeadFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [form, setForm] = useState({
    company_name: '',
    contact_person: '',
    email: '',
    phone: '',
    org_number: '',
    fleet_size: '',
    message: '',
  });

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // Calculate lead score based on fleet size and completeness
  const calcLeadScore = (data: typeof form): number => {
    let score = 0;
    if (data.phone.trim()) score += 10;
    if (data.org_number.trim()) score += 10;
    if (data.message.trim()) score += 5;
    const fleet = data.fleet_size.trim().toLowerCase();
    const fleetNum = parseInt(fleet, 10);
    if (!isNaN(fleetNum)) {
      if (fleetNum >= 20) score += 30;
      else if (fleetNum >= 10) score += 20;
      else if (fleetNum >= 5) score += 10;
      else score += 5;
    }
    return score;
  };

  // Extract UTM params from URL
  const getUtmParams = () => {
    const params = new URLSearchParams(window.location.search);
    return {
      utm_source: params.get('utm_source') || null,
      utm_medium: params.get('utm_medium') || null,
      utm_campaign: params.get('utm_campaign') || null,
      utm_content: params.get('utm_content') || null,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMessage('');
    if (!form.company_name.trim() || !form.contact_person.trim() || !form.email.trim()) {
      setErrorMessage('Fyll i företagsnamn, namn och e-post.');
      toast.error('Fyll i företagsnamn, namn och e-post');
      return;
    }
    setSubmitting(true);
    const utmParams = getUtmParams();
    const leadScore = calcLeadScore(form);
    const { error } = await Promise.resolve(supabase.from('leads').insert({
      company_name: form.company_name.trim(),
      contact_person: form.contact_person.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      org_number: form.org_number.trim() || null,
      fleet_size: form.fleet_size.trim() || null,
      message: form.message.trim() || null,
      ...utmParams,
      lead_score: leadScore,
    })).catch(() => ({ error: { message: 'Network request failed' } }));
    setSubmitting(false);
    if (error) {
      try { (await import('@/lib/track')).track('lead_submit_error', { message: error.message }); } catch { /* noop */ }
      setErrorMessage('Det gick inte att skicka. Dina uppgifter finns kvar – försök igen.');
      toast.error('Något gick fel. Försök igen.');
      return;
    }

    trackLeadSubmitted('lead_form');

    // Send admin notification email (fire and forget)
    supabase.functions.invoke('send-email', {
      body: {
        to: 'info@auroramedia.se',
        templateName: 'new-lead-notification',
        templateData: {
          companyName: form.company_name.trim(),
          contactPerson: form.contact_person.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          fleetSize: form.fleet_size.trim() || null,
          message: form.message.trim() || null,
        },
      },
    }).catch((err) => console.warn('Failed to send lead notification:', err));

    setSubmitted(true);
    toast.success('Tack! Vi hör av oss inom kort.');
    onSuccess?.();
  };

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="py-6 space-y-5 text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.1, type: 'spring', stiffness: 220, damping: 14 }}
          className="relative mx-auto h-16 w-16"
        >
          <div className="absolute inset-0 rounded-full bg-success/15 motion-safe:animate-pulse" />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
            <CheckCircle2 className="h-9 w-9 text-success" />
          </div>
        </motion.div>

        <div className="space-y-2">
          <h3 className="text-xl font-semibold text-foreground">
            Tack {form.contact_person.split(' ')[0] || 'så mycket'} — vi hörs snart!
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
            Vi har tagit emot din intresseanmälan och återkommer för att prata om vad er verksamhet behöver.
          </p>
        </div>

        <div className="mx-auto max-w-sm rounded-lg border border-border bg-secondary/40 p-4 text-left space-y-3">
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">Nästa steg</p>
              <p className="text-sm text-muted-foreground">Vi återkommer via e-post eller telefon för att följa upp din förfrågan.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MailIcon className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">Vi kontaktar dig här</p>
              <p className="text-sm text-muted-foreground">
                {form.email}
              </p>
            </div>
          </div>
        </div>

      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" aria-busy={submitting}>
      <div className={compact ? 'space-y-3' : 'grid sm:grid-cols-2 gap-4'}>
        <div className="space-y-1.5">
          <Label htmlFor="lead-company" className="text-sm flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
            Företagsnamn <span className="text-destructive">*</span>
          </Label>
          <Input
            id="lead-company"
            autoComplete="organization"
            maxLength={150}
            value={form.company_name}
            onChange={(e) => handleChange('company_name', e.target.value)}
            placeholder="Ert företagsnamn"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lead-person" className="text-sm flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-muted-foreground" />
            Kontaktperson <span className="text-destructive">*</span>
          </Label>
          <Input
            id="lead-person"
            autoComplete="name"
            maxLength={100}
            value={form.contact_person}
            onChange={(e) => handleChange('contact_person', e.target.value)}
            placeholder="Ditt namn"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lead-email" className="text-sm flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-muted-foreground" />
            E-post <span className="text-destructive">*</span>
          </Label>
          <Input
            id="lead-email"
            autoComplete="email"
            maxLength={255}
            type="email"
            value={form.email}
            onChange={(e) => handleChange('email', e.target.value)}
            placeholder="namn@foretag.se"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lead-phone" className="text-sm flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5 text-muted-foreground" />
            Telefon (valfritt)
          </Label>
          <Input
            id="lead-phone"
            autoComplete="tel"
            maxLength={40}
            type="tel"
            value={form.phone}
            onChange={(e) => handleChange('phone', e.target.value)}
            placeholder="070-123 45 67"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lead-org" className="text-sm flex items-center gap-1.5">
            <Hash className="h-3.5 w-3.5 text-muted-foreground" />
            Org.nummer (valfritt)
          </Label>
          <Input
            id="lead-org"
            value={form.org_number}
            onChange={(e) => handleChange('org_number', e.target.value)}
            placeholder="556000-0000"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lead-fleet" className="text-sm flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5 text-muted-foreground" />
            Antal fordon/förare (valfritt)
          </Label>
          <Input
            id="lead-fleet"
            value={form.fleet_size}
            onChange={(e) => handleChange('fleet_size', e.target.value)}
            placeholder="t.ex. 5 bilar, 8 förare"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="lead-message" className="text-sm">Meddelande (valfritt)</Label>
        <Textarea
          id="lead-message"
          value={form.message}
          onChange={(e) => handleChange('message', e.target.value)}
          placeholder="Berätta kort om era behov..."
          rows={compact ? 2 : 3}
        />
      </div>
      {errorMessage && <p role="alert" className="rounded-2xl border border-destructive/50 bg-destructive/15 p-3 text-sm text-foreground">{errorMessage}</p>}
      <Button type="submit" className="w-full" size="lg" disabled={submitting}>
        {submitting ? 'Skickar...' : (
          <>
            <Send className="h-4 w-4 mr-2" />
            Skicka intresseanmälan
          </>
        )}
      </Button>
    </form>
  );
}
