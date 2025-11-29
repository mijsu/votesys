
import { useState, useEffect } from "react";
import { getPhotoUrl } from "@/lib/utils";
// Helper to extract filename from photo value
function extractPhotoFilename(photo?: string) {
  if (!photo) return undefined;
  if (photo.startsWith('/api/uploads/')) return photo.replace('/api/uploads/', '');
  if (photo.startsWith('/uploads/')) return photo.replace('/uploads/', '');
  return photo;
}
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Plus, X, Users, Calendar, Save, AlertCircle } from "lucide-react";

interface Candidate {
  id: string;
  name: string;
  bio: string;
  photo?: string; // data URL or remote URL
}

interface Position {
  id: string;
  title: string;
  maxVotes: number;
  candidates: Candidate[];
}

interface ElectionData {
  id?: string;
  title: string;
  description: string;
  startDate: string;
  startTime?: string;
  endDate: string;
  endTime?: string;
  positions: Position[];
}

interface ElectionManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  election?: ElectionData | null;
  onSave?: (electionData: ElectionData) => void;
  isSubmitting?: boolean;
}

export default function ElectionManagementModal({ 
  isOpen, 
  onClose, 
  election, 
  onSave, 
  isSubmitting 
}: ElectionManagementModalProps) {
  const [formData, setFormData] = useState<ElectionData>({
    title: '',
    description: '',
    startDate: '',
    startTime: '00:00',
    endDate: '',
    endTime: '23:59',
    positions: []
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadingMap, setUploadingMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (election) {
      // Parse the ISO datetime strings to extract date and time
      const startDateTime = new Date(election.startDate);
      const endDateTime = new Date(election.endDate);
      
      const startDateStr = election.startDate.split('T')[0];
      const startTimeStr = `${String(startDateTime.getHours()).padStart(2, '0')}:${String(startDateTime.getMinutes()).padStart(2, '0')}`;
      
      const endDateStr = election.endDate.split('T')[0];
      const endTimeStr = `${String(endDateTime.getHours()).padStart(2, '0')}:${String(endDateTime.getMinutes()).padStart(2, '0')}`;
      
      setFormData({
        id: election.id,
        title: election.title,
        description: election.description,
        startDate: startDateStr,
        startTime: startTimeStr,
        endDate: endDateStr,
        endTime: endTimeStr,
        positions: election.positions.map(pos => ({
          ...pos,
          candidates: pos.candidates.map(cand => ({
            ...cand,
            photo: getPhotoUrl(cand.photo)
          }))
        }))
      });
    } else {
      setFormData({
        title: '',
        description: '',
        startDate: '',
        startTime: '00:00',
        endDate: '',
        endTime: '23:59',
        positions: []
      });
    }
    setErrors({});
  }, [election, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }
    
    if (!formData.startDate) {
      newErrors.startDate = 'Start date is required';
    }
    
    if (!formData.endDate) {
      newErrors.endDate = 'End date is required';
    }
    
    if (formData.startDate && formData.endDate && formData.startDate >= formData.endDate) {
      newErrors.endDate = 'End date must be after start date';
    }
    
    if (formData.positions.length === 0) {
      newErrors.positions = 'At least one position is required';
    }
    
    formData.positions.forEach((position, index) => {
      if (!position.title.trim()) {
        newErrors[`position_${index}_title`] = 'Position title is required';
      }
      if (position.candidates.length < 2) {
        newErrors[`position_${index}_candidates`] = 'At least 2 candidates required per position';
      }
      position.candidates.forEach((candidate, candidateIndex) => {
        if (!candidate.name.trim()) {
          newErrors[`candidate_${index}_${candidateIndex}_name`] = 'Candidate name is required';
        }
        if (!candidate.bio.trim()) {
          newErrors[`candidate_${index}_${candidateIndex}_bio`] = 'Candidate bio is required';
        }
      });
    });
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) return;
    // Normalize all candidate photo fields to filenames before saving
    const normalizedPositions = formData.positions.map(pos => ({
      ...pos,
      candidates: pos.candidates.map(cand => ({
        ...cand,
        photo: extractPhotoFilename(cand.photo)
      }))
    }));
    // Debug log: print candidate photo filenames before saving
    normalizedPositions.forEach((pos, posIdx) => {
      pos.candidates.forEach((cand, candIdx) => {
        console.log(`Position ${posIdx} Candidate ${candIdx} photo:`, cand.photo);
      });
    });
    const electionData: ElectionData = {
      ...formData,
      positions: normalizedPositions,
      startDate: `${formData.startDate}T${formData.startTime || '00:00'}:00Z`,
      endDate: `${formData.endDate}T${formData.endTime || '23:59'}:59Z`
    };
    onSave?.(electionData);
  };

  const addPosition = () => {
    const newPosition: Position = {
      id: `pos_${Date.now()}`,
      title: '',
      maxVotes: 1,
      candidates: []
    };
    
    setFormData(prev => ({
      ...prev,
      positions: [...prev.positions, newPosition]
    }));
  };

  const removePosition = (index: number) => {
    setFormData(prev => ({
      ...prev,
      positions: prev.positions.filter((_, i) => i !== index)
    }));
  };

  const updatePosition = (index: number, field: keyof Position, value: any) => {
    setFormData(prev => ({
      ...prev,
      positions: prev.positions.map((pos, i) => 
        i === index ? { ...pos, [field]: value } : pos
      )
    }));
  };

  const addCandidate = (positionIndex: number) => {
    const newCandidate: Candidate = {
      id: `cand_${Date.now()}`,
      name: '',
      bio: ''
    };
    
    setFormData(prev => ({
      ...prev,
      positions: prev.positions.map((pos, i) => 
        i === positionIndex 
          ? { ...pos, candidates: [...pos.candidates, newCandidate] }
          : pos
      )
    }));
  };

  const removeCandidate = (positionIndex: number, candidateIndex: number) => {
    setFormData(prev => ({
      ...prev,
      positions: prev.positions.map((pos, i) => 
        i === positionIndex 
          ? { ...pos, candidates: pos.candidates.filter((_, ci) => ci !== candidateIndex) }
          : pos
      )
    }));
  };

  const updateCandidate = (positionIndex: number, candidateIndex: number, field: keyof Candidate, value: string) => {
    setFormData(prev => ({
      ...prev,
      positions: prev.positions.map((pos, i) => 
        i === positionIndex 
          ? { 
              ...pos, 
              candidates: pos.candidates.map((cand, ci) => 
                ci === candidateIndex ? { ...cand, [field]: value } : cand
              )
            }
          : pos
      )
    }));
  };

  // Handle image file input and convert to data URL for preview/storage
  const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
  const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

  const handleCandidatePhoto = async (positionIndex: number, candidateIndex: number, file?: File) => {
    if (!file) return;
    // validate type
    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrors(prev => ({ ...prev, [`candidate_${positionIndex}_${candidateIndex}_photo`]: 'Unsupported file type. Use PNG/JPEG/WEBP/GIF.' }));
      return;
    }
    // validate size
    if (file.size > MAX_FILE_SIZE) {
      setErrors(prev => ({ ...prev, [`candidate_${positionIndex}_${candidateIndex}_photo`]: 'Image too large. Max 2 MB.' }));
      return;
    }
    // clear any previous photo error for this candidate
    setErrors(prev => {
      const copy = { ...prev };
      delete copy[`candidate_${positionIndex}_${candidateIndex}_photo`];
      return copy;
    });
    const key = `${positionIndex}_${candidateIndex}`;
    setUploadingMap(prev => ({ ...prev, [key]: true }));

    // Try uploading to server first
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const resp = await fetch('/api/upload/candidate-photo', {
        method: 'POST',
        body: fd,
        credentials: 'include'
      });
      if (resp.ok) {
        const data = await resp.json();
        // Store only the filename, not the full URL
        if (data.filename) {
          updateCandidate(positionIndex, candidateIndex, 'photo', data.filename);
          setUploadingMap(prev => ({ ...prev, [key]: false }));
          return;
        }
        // If path is present, extract filename from it
        if (data.path) {
          const parts = data.path.split('/');
          const filename = parts[parts.length - 1];
          updateCandidate(positionIndex, candidateIndex, 'photo', filename);
          setUploadingMap(prev => ({ ...prev, [key]: false }));
          return;
        }
      }
      // If upload failed or didn't return a URL, fallback to base64
    } catch (err) {
      // network or server error - fallback to base64 below
      console.error('Upload failed, falling back to data URL:', err);
    }

    // Fallback: read as data URL
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string | null;
      if (!result) {
        setUploadingMap(prev => ({ ...prev, [key]: false }));
        return;
      }
      updateCandidate(positionIndex, candidateIndex, 'photo', result);
      setUploadingMap(prev => ({ ...prev, [key]: false }));
    };
    reader.readAsDataURL(file);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            {election ? 'Edit Election' : 'Create New Election'}
          </DialogTitle>
          <DialogDescription>
            {election ? 'Modify election details and positions.' : 'Set up a new election with positions and candidates.'}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Basic Information */}
          <Card className="border-slate-700 bg-gradient-to-br from-slate-900 to-slate-800">
            <CardHeader className="border-b border-slate-700">
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="h-5 w-5 text-blue-400" />
                Election Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              {/* Title and Description */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-sm font-semibold text-slate-300">Election Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g., Student Council Elections 2025"
                    className="bg-slate-800 border-slate-600 text-white placeholder-slate-500 focus:ring-blue-500"
                    data-testid="input-election-title"
                  />
                  {errors.title && (
                    <p className="text-sm text-red-400">{errors.title}</p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="description" className="text-sm font-semibold text-slate-300">Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Brief description of the election..."
                    rows={3}
                    className="bg-slate-800 border-slate-600 text-white placeholder-slate-500 resize-none focus:ring-blue-500"
                    data-testid="textarea-election-description"
                  />
                  {errors.description && (
                    <p className="text-sm text-red-400">{errors.description}</p>
                  )}
                </div>
              </div>

              {/* Date and Time Selection */}
              <div className="space-y-4 pt-4 border-t border-slate-700">
                <div className="flex items-center gap-2 mb-4">
                  <Calendar className="h-4 w-4 text-blue-400" />
                  <Label className="text-sm font-semibold text-slate-300">Voting Period</Label>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Start Date and Time */}
                  <div className="space-y-4 p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Start Time</div>
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label htmlFor="startDate" className="text-sm text-slate-300">Date *</Label>
                        <Input
                          id="startDate"
                          type="date"
                          value={formData.startDate}
                          onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                          className="bg-slate-700 border-slate-600 text-white focus:ring-blue-500"
                          data-testid="input-start-date"
                        />
                        {errors.startDate && (
                          <p className="text-sm text-red-400">{errors.startDate}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="startTime" className="text-sm text-slate-300">Time *</Label>
                        <Input
                          id="startTime"
                          type="time"
                          value={formData.startTime || '00:00'}
                          onChange={(e) => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
                          className="bg-slate-700 border-slate-600 text-white focus:ring-blue-500"
                          data-testid="input-start-time"
                        />
                      </div>
                    </div>
                  </div>

                  {/* End Date and Time */}
                  <div className="space-y-4 p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">End Time</div>
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label htmlFor="endDate" className="text-sm text-slate-300">Date *</Label>
                        <Input
                          id="endDate"
                          type="date"
                          value={formData.endDate}
                          onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                          className="bg-slate-700 border-slate-600 text-white focus:ring-blue-500"
                          data-testid="input-end-date"
                        />
                        {errors.endDate && (
                          <p className="text-sm text-red-400">{errors.endDate}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="endTime" className="text-sm text-slate-300">Time *</Label>
                        <Input
                          id="endTime"
                          type="time"
                          value={formData.endTime || '23:59'}
                          onChange={(e) => setFormData(prev => ({ ...prev, endTime: e.target.value }))}
                          className="bg-slate-700 border-slate-600 text-white focus:ring-blue-500"
                          data-testid="input-end-time"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Positions */}
          <Card className="border-slate-700 bg-gradient-to-br from-slate-900 to-slate-800">
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-700">
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-400" />
                Positions & Candidates
              </CardTitle>
              <Button onClick={addPosition} size="sm" className="bg-blue-600 hover:bg-blue-700" data-testid="button-add-position">
                <Plus className="h-4 w-4 mr-2" />
                Add Position
              </Button>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              {errors.positions && (
                <Alert variant="destructive" className="bg-red-900/20 border-red-800">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-red-400">{errors.positions}</AlertDescription>
                </Alert>
              )}
              
              {formData.positions.map((position, positionIndex) => (
                <Card key={position.id} className="border-slate-700 bg-slate-800 border-2">
                  <CardHeader className="flex flex-row items-center justify-between border-b border-slate-700">
                    <div className="flex-1 space-y-2">
                      <Label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Position Name</Label>
                      <Input
                        value={position.title}
                        onChange={(e) => updatePosition(positionIndex, 'title', e.target.value)}
                        placeholder="e.g., President, Vice President"
                        className="bg-slate-700 border-slate-600 text-white placeholder-slate-500 font-semibold text-lg focus:ring-blue-500"
                        data-testid={`input-position-title-${positionIndex}`}
                      />
                      {errors[`position_${positionIndex}_title`] && (
                        <p className="text-sm text-red-400">{errors[`position_${positionIndex}_title`]}</p>
                      )}
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => removePosition(positionIndex)}
                      className="ml-4 bg-red-600 hover:bg-red-700"
                      data-testid={`button-remove-position-${positionIndex}`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </CardHeader>
                  
                  <CardContent className="space-y-4 pt-6">
                    {errors[`position_${positionIndex}_candidates`] && (
                      <Alert variant="destructive" className="bg-red-900/20 border-red-800">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription className="text-red-400">{errors[`position_${positionIndex}_candidates`]}</AlertDescription>
                      </Alert>
                    )}
                    
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-semibold text-slate-300">Candidates</Label>
                      <Button
                        size="sm"
                        onClick={() => addCandidate(positionIndex)}
                        className="bg-blue-600 hover:bg-blue-700"
                        data-testid={`button-add-candidate-${positionIndex}`}
                      >
                        <Plus className="h-3 w-3 mr-2" />
                        Add Candidate
                      </Button>
                    </div>
                    
                    <div className="space-y-3">
                      {position.candidates.map((candidate, candidateIndex) => (
                        <div key={candidate.id} className="bg-gradient-to-r from-slate-900 to-slate-800 border border-slate-700 rounded-xl p-5 space-y-4 hover:border-slate-600 transition-colors shadow-lg">
                          {/* Header with candidate name and delete button */}
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <Label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Candidate Name</Label>
                              <Input
                                value={candidate.name}
                                onChange={(e) => updateCandidate(positionIndex, candidateIndex, 'name', e.target.value)}
                                placeholder="Enter candidate name"
                                className="bg-slate-800 border-slate-600 text-white placeholder-slate-500 font-semibold text-lg"
                                data-testid={`input-candidate-name-${positionIndex}-${candidateIndex}`}
                              />
                              {errors[`candidate_${positionIndex}_${candidateIndex}_name`] && (
                                <p className="text-xs text-red-400 mt-1.5">
                                  {errors[`candidate_${positionIndex}_${candidateIndex}_name`]}
                                </p>
                              )}
                            </div>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => removeCandidate(positionIndex, candidateIndex)}
                              className="ml-4 bg-red-600 hover:bg-red-700"
                              data-testid={`button-remove-candidate-${positionIndex}-${candidateIndex}`}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>

                          {/* Content grid: Manifesto and Photo */}
                          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                            {/* Manifesto Section */}
                            <div className="lg:col-span-2 space-y-2">
                              <Label htmlFor={`bio-${positionIndex}-${candidateIndex}`} className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Manifesto / Platform</Label>
                              <Textarea
                                id={`bio-${positionIndex}-${candidateIndex}`}
                                value={candidate.bio}
                                onChange={(e) => updateCandidate(positionIndex, candidateIndex, 'bio', e.target.value)}
                                placeholder="Enter the candidate's manifesto, platform, and key promises..."
                                rows={5}
                                className="bg-slate-800 border-slate-600 text-white placeholder-slate-500 resize-none focus:ring-blue-500"
                                data-testid={`textarea-candidate-bio-${positionIndex}-${candidateIndex}`}
                              />
                              {errors[`candidate_${positionIndex}_${candidateIndex}_bio`] && (
                                <p className="text-xs text-red-400 mt-1.5">
                                  {errors[`candidate_${positionIndex}_${candidateIndex}_bio`]}
                                </p>
                              )}
                            </div>

                            {/* Photo Section */}
                            <div className="space-y-3">
                              <Label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Profile Photo</Label>
                              <div className="flex flex-col gap-3">
                                {/* Photo Preview */}
                                <div className="w-full aspect-square bg-gradient-to-br from-slate-700 to-slate-800 rounded-lg overflow-hidden flex items-center justify-center border-2 border-dashed border-slate-600 hover:border-slate-500 transition-colors">
                                  {candidate.photo ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={candidate.photo} alt={candidate.name || 'candidate photo'} className="object-cover w-full h-full" />
                                  ) : (
                                    <div className="text-center">
                                      <Users className="h-8 w-8 text-slate-500 mx-auto mb-2" />
                                      <div className="text-xs text-slate-400">No photo</div>
                                    </div>
                                  )}
                                </div>

                                {/* Upload Button */}
                                <label className="cursor-pointer">
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) handleCandidatePhoto(positionIndex, candidateIndex, f);
                                    }}
                                    className="hidden"
                                    data-testid={`input-candidate-photo-${positionIndex}-${candidateIndex}`}
                                  />
                                  <div className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-3 rounded-lg text-sm text-center transition-colors">
                                    {uploadingMap[`${positionIndex}_${candidateIndex}`] ? 'Uploading...' : 'Upload Photo'}
                                  </div>
                                </label>

                                {/* Remove Photo Button */}
                                {candidate.photo && (
                                  <Button 
                                    variant="secondary" 
                                    size="sm" 
                                    onClick={() => updateCandidate(positionIndex, candidateIndex, 'photo', '')}
                                    className="w-full bg-slate-700 hover:bg-slate-600 text-white"
                                  >
                                    Remove Photo
                                  </Button>
                                )}

                                {/* Error Message */}
                                {errors[`candidate_${positionIndex}_${candidateIndex}_photo`] && (
                                  <p className="text-xs text-red-400 text-center">{errors[`candidate_${positionIndex}_${candidateIndex}_photo`]}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {formData.positions.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No positions added yet. Click "Add Position" to get started.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isSubmitting}
              data-testid="button-cancel-election"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              className="flex-1"
              disabled={isSubmitting}
              data-testid="button-save-election"
            >
              {isSubmitting ? (
                <>Loading...</>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {election ? 'Update Election' : 'Create Election'}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
